#!/usr/bin/env python3
"""ETL do export do WhatsApp do grupo Didicos.

Uso:
    python3 didicos/etl/etl.py CAMINHO_DO_ZIP_OU_TXT [PASTA_DE_SAIDA]

Gera um banco SQLite (didicos.db) com tres camadas:
    bronze_mensagens  uma linha por mensagem, como veio no arquivo
    prata_mensagens   autor unificado, tipo da mensagem, texto limpo
    ouro_mensagens    todos os parametros calculados por mensagem
    ouro_conversas    uma linha por conversa (bloco separado por silencio)
    pessoas           integrantes e apelidos (vem de pessoas.json)

So usa a biblioteca padrao do Python. A conversa em si nunca vai para o Git:
a pasta de saida esta no .gitignore.
"""
import json
import re
import sqlite3
import sys
import zipfile
from bisect import bisect_right
from collections import Counter
from datetime import datetime
from pathlib import Path

AQUI = Path(__file__).resolve().parent

# ---------------------------------------------------------------- parametros
SILENCIO_NOVA_CONVERSA_MIN = 60   # silencio que separa duas conversas
JANELA_RISADA_S = 120             # risada ate 2 min depois conta para a mensagem
JANELA_RESPOSTA_S = 300           # resposta provavel: ate 5 min depois
JANELA_VACUO_S = 1800             # pergunta sem resposta em 30 min = vacuo
SILENCIO_RESSUSCITOU_H = 12       # abrir conversa depois disso = ressuscitou o grupo

LRM = "‎"  # marca invisivel que o WhatsApp poe antes de avisos e midias
CABECALHO = re.compile(
    r"^‎?\[(\d{2})/(\d{2})/(\d{4}), (\d{2}):(\d{2}):(\d{2})\] ([^:]+?):(?: |$)", re.M
)

# marcador no fim do corpo -> tipo da mensagem
MIDIAS = [
    ("figurinha omitida", "figurinha"),
    ("imagem ocultada", "imagem"),
    ("áudio ocultado", "audio"),
    ("recado de vídeo omitido", "video_recado"),
    ("vídeo omitido", "video"),
    ("GIF omitido", "gif"),
    ("documento omitido", "documento"),
    ("Cartão do contato omitido", "contato"),
]
# avisos do proprio WhatsApp -> subtipo
SISTEMA = [
    (r"fixou uma mensagem", "fixou"),
    (r"mudou o nome do grupo", "mudou_nome"),
    (r"mudou a descrição", "mudou_descricao"),
    (r"mudou a imagem|apagou a imagem", "mudou_imagem"),
    (r"foi adicionad|adicionou |entrou usando", "entrada"),
    (r" removeu ", "remocao"),
    (r" saiu\.?$", "saida"),
    (r"admin", "admin"),
    (r"Ligação de (voz|vídeo)", "ligacao"),
    (r"Aguardando mensagem", "aguardando"),
    (r"criou (o|este) grupo|criptografia|mudou as configurações|mensagens temporárias", "outro"),
]

RISADA = re.compile(
    r"(?<![a-zà-ú])(k{2,}|(?:ha){2,}h?|(?:he){2,}h?|(?:hu[ae]){2,}h?|(?:rs){2,}|ah?uah[ua]+h?)(?![a-zà-ú])",
    re.I,
)
EMOJI_RISADA = "😂🤣😹"
EMOJI = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF\U00002B00-\U00002BFF←-⇿]"
)
LINK = re.compile(r"https?://([^/\s]+)\S*")
MENCAO = re.compile(r"@⁨‎?([^⁩]*)⁩")
ALONGAMENTO = re.compile(r"([a-zà-ú])\1{2,}", re.I)
PALAVRA = re.compile(r"[a-zà-ú0-9]+", re.I)
PALAVROES = {
    "porra", "caralho", "krl", "crl", "krlh", "pqp", "fdp", "foda", "fodase", "foder", "fodeu",
    "merda", "bosta", "cu", "cuzao", "cuzão", "puta", "puto", "viado", "vsf", "tnc", "buceta",
    "desgraça", "desgraca", "arrombado", "cacete", "pica", "piroca", "otario", "otário", "babaca",
}
FERIADOS_FIXOS = {
    (1, 1): "ano_novo", (4, 21): "tiradentes", (5, 1): "trabalho", (9, 7): "independencia",
    (10, 12): "aparecida", (11, 2): "finados", (11, 15): "republica", (12, 24): "vespera_natal",
    (12, 25): "natal", (12, 31): "reveillon",
}
DIAS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"]


# ------------------------------------------------------------------ extracao
def ler_texto(caminho: Path) -> str:
    """Le o _chat.txt, de dentro do zip ou direto."""
    if caminho.suffix.lower() == ".zip":
        with zipfile.ZipFile(caminho) as z:
            nome = next(n for n in z.namelist() if n.endswith(".txt"))
            bruto = z.read(nome)
    else:
        bruto = caminho.read_bytes()
    return bruto.decode("utf-8").replace("\r", "")


def bronze(texto: str):
    """Quebra o arquivo em mensagens. Linhas sem cabecalho continuam a anterior."""
    marcas = list(CABECALHO.finditer(texto))
    for i, m in enumerate(marcas):
        fim = marcas[i + 1].start() if i + 1 < len(marcas) else len(texto)
        d, mes, a, h, mi, s, autor = m.groups()
        yield {
            "msg_id": i + 1,
            "ts": datetime(int(a), int(mes), int(d), int(h), int(mi), int(s)),
            "autor_bruto": autor.replace(LRM, "").replace(" ", " ").replace("‪", "").strip(),
            "corpo": texto[m.end():fim].rstrip("\n"),
        }


# ------------------------------------------------------------ transformacao
def carregar_pessoas():
    cfg = json.loads((AQUI / "pessoas.json").read_text(encoding="utf-8"))
    return cfg["regras"], cfg["pessoas"]


def quem_e(nome: str, regras) -> str:
    for r in regras:
        if nome.startswith(r["comeca_com"]):
            return r["id"]
    return "_desconhecido"


def prata(msg: dict, regras, apelidos_para_id) -> dict:
    """Unifica o autor e descobre o tipo da mensagem."""
    corpo = msg["corpo"]
    autor = quem_e(msg["autor_bruto"], regras)
    editada = "<Mensagem editada>" in corpo
    corpo = corpo.replace(LRM + "<Mensagem editada>", "").strip()

    mencoes_brutas = MENCAO.findall(corpo)
    limpo = MENCAO.sub(lambda m: "@" + m.group(1).replace("\xa0", " "), corpo).replace(LRM, "").strip()

    tipo, subtipo, texto = "texto", None, limpo
    if msg["corpo"].startswith(LRM) or autor == "_sistema":
        for padrao, sub in SISTEMA:
            if re.search(padrao, limpo):
                tipo, subtipo, texto = "sistema", sub, limpo
                break
    if tipo == "texto":
        if limpo == "Mensagem apagada" or limpo.startswith("Você apagou"):
            tipo, texto = "apagada", ""
        elif limpo == "":
            tipo = "vazia"  # cabecalho sem corpo: em geral midia de visualizacao unica
        elif limpo.startswith("ENQUETE:"):
            tipo = "enquete"
        elif limpo.startswith("Localização:"):
            tipo, texto = "localizacao", limpo
        else:
            for marcador, t in MIDIAS:
                if limpo.endswith(marcador):
                    tipo = t
                    texto = limpo[: -len(marcador)].rstrip(" •").strip()  # sobra a legenda
                    if t == "documento":
                        texto = re.sub(r"\s*•\s*\d+ páginas?$", "", texto)
                    break
    if autor == "_sistema" and tipo == "texto":
        tipo, subtipo = "sistema", "outro"

    mencoes = []
    for n in mencoes_brutas:
        n = n.replace("\xa0", " ").replace(LRM, "").strip()
        mencoes.append("todos" if n.lower() == "todos" else apelidos_para_id.get(n.lower(), quem_e(n, regras)))

    return {**msg, "autor": autor, "tipo": tipo, "subtipo": subtipo, "texto": texto,
            "editada": int(editada), "lista_mencoes": mencoes}


def periodo_do_dia(h: int) -> str:
    return "madrugada" if h < 6 else "manha" if h < 12 else "tarde" if h < 18 else "noite"


def forma_do_texto(m: dict) -> dict:
    """Parametros que saem so do texto da mensagem."""
    t = m["texto"] if m["tipo"] != "sistema" else ""
    palavras = PALAVRA.findall(LINK.sub(" ", t))
    emojis = EMOJI.findall(t)
    risadas = RISADA.findall(t)
    tam_risada = max((len(r) for r in risadas), default=0)
    emoji_risada = sum(e in EMOJI_RISADA for e in emojis)
    resto = EMOJI.sub("", RISADA.sub("", t)).strip(" .!?️‍")
    letras = [c for c in t if c.isalpha()]
    links = LINK.findall(t)
    dominio = re.sub(r"^(www|m|vm|vt)\.", "", links[0].lower()) if links else None
    palavroes = sum(p.lower() in PALAVROES for p in palavras)
    return {
        "n_caracteres": len(t),
        "n_palavras": len(palavras),
        "n_emojis": len(emojis),
        "emojis": "".join(emojis) or None,
        "tem_risada": int(bool(risadas) or emoji_risada > 0),
        "intensidade_risada": tam_risada + 3 * emoji_risada,
        "so_risada": int((bool(risadas) or emoji_risada > 0) and not resto),
        "caixa_alta": int(len(letras) >= 4 and sum(c.isupper() for c in letras) / len(letras) > 0.8),
        "alongamento": int(bool(ALONGAMENTO.search(RISADA.sub("", t)))),
        "tem_pergunta": int("?" in LINK.sub("", t)),
        "n_palavroes": palavroes,
        "tem_link": int(bool(links)),
        "dominio_link": dominio,
        "tem_legenda": int(m["tipo"] in ("imagem", "video", "gif", "documento") and bool(t)),
        "mencoes": ",".join(m["lista_mencoes"]) or None,
        "menciona_todos": int("todos" in m["lista_mencoes"]),
        # serve para decidir o que vale mandar para a IA
        "tem_conteudo": int(m["tipo"] in ("texto", "enquete", "imagem", "video")
                            and len(palavras) > 3 and bool(resto)),
    }


def dinamica(msgs: list) -> None:
    """Parametros que dependem da sequencia: conversa, rajada, resposta, risadas, vacuo."""
    humanas = [m for m in msgs if m["tipo"] != "sistema" and not m["autor"].startswith("_")]
    for m in msgs:
        m.update(conversa_id=None, abre_conversa=0, fecha_conversa=0, segundos_desde_anterior=None,
                 quebrou_silencio_h=None, rajada_id=None, posicao_na_rajada=None, autor_anterior=None,
                 respondeu_a_provavel=None, risadas_recebidas=0, quem_riu=None, ficou_no_vacuo=0)

    conversa = rajada = 0
    ant = None
    for m in humanas:
        gap = (m["ts"] - ant["ts"]).total_seconds() if ant else None
        if ant is None or gap > SILENCIO_NOVA_CONVERSA_MIN * 60:
            conversa += 1
            m["abre_conversa"] = 1
            if ant:
                ant["fecha_conversa"] = 1
                if gap >= SILENCIO_RESSUSCITOU_H * 3600:
                    m["quebrou_silencio_h"] = round(gap / 3600, 1)
        m["conversa_id"] = conversa
        m["segundos_desde_anterior"] = int(gap) if gap is not None else None
        if ant is None or ant["autor"] != m["autor"] or m["abre_conversa"]:
            rajada += 1
            m["posicao_na_rajada"] = 1
        else:
            m["posicao_na_rajada"] = ant["posicao_na_rajada"] + 1
        m["rajada_id"] = rajada
        if ant and not m["abre_conversa"]:
            m["autor_anterior"] = ant["autor"]
        ant = m
    if ant:
        ant["fecha_conversa"] = 1

    # resposta provavel: quem foi mencionado; senao, o ultimo autor diferente ate 5 min antes
    ultimo_de_outro = {}
    recentes = []
    for m in humanas:
        alvo = next((x for x in m["lista_mencoes"] if x != "todos" and x != m["autor"]), None)
        if not alvo:
            for a in reversed(recentes[-8:]):
                if a["autor"] != m["autor"] and a["conversa_id"] == m["conversa_id"] \
                        and (m["ts"] - a["ts"]).total_seconds() <= JANELA_RESPOSTA_S:
                    alvo = a["autor"]
                    break
        m["respondeu_a_provavel"] = alvo
        recentes.append(m)
        if len(recentes) > 16:
            recentes.pop(0)

    # risadas recebidas: cada risada vai para a ultima mensagem "de verdade" de outra pessoa
    riu = {}
    for i, m in enumerate(humanas):
        if not m["tem_risada"]:
            continue
        for a in reversed(humanas[max(0, i - 25):i]):
            if (m["ts"] - a["ts"]).total_seconds() > JANELA_RISADA_S:
                break
            if a["autor"] != m["autor"] and not a["so_risada"] and a["tipo"] != "apagada":
                a["risadas_recebidas"] += 1
                riu.setdefault(a["msg_id"], set()).add(m["autor"])
                break
    for m in humanas:
        if m["msg_id"] in riu:
            m["quem_riu"] = ",".join(sorted(riu[m["msg_id"]]))

    # vacuo: perguntou e ninguem mais falou em 30 min
    for i, m in enumerate(humanas):
        if not m["tem_pergunta"] or m["tipo"] != "texto":
            continue
        respondido = False
        for p in humanas[i + 1:i + 40]:
            if (p["ts"] - m["ts"]).total_seconds() > JANELA_VACUO_S:
                break
            if p["autor"] != m["autor"]:
                respondido = True
                break
        m["ficou_no_vacuo"] = int(not respondido)


def tempo(m: dict) -> dict:
    ts = m["ts"]
    return {
        "data": ts.strftime("%Y-%m-%d"), "ano": ts.year, "mes": ts.month,
        "ano_mes": ts.strftime("%Y-%m"), "dia_semana": DIAS[ts.weekday()], "hora": ts.hour,
        "periodo_dia": periodo_do_dia(ts.hour),
        "fim_de_semana": int(ts.weekday() >= 5 or (ts.weekday() == 4 and ts.hour >= 18)),
        "feriado": FERIADOS_FIXOS.get((ts.month, ts.day)),
    }


def resumo_conversas(msgs: list) -> list:
    """Uma linha por conversa, para o BI e para decidir o que a IA le."""
    por_conversa = {}
    for m in msgs:
        if m["conversa_id"]:
            por_conversa.setdefault(m["conversa_id"], []).append(m)
    linhas = []
    for cid, ms in por_conversa.items():
        autores = Counter(m["autor"] for m in ms)
        linhas.append({
            "conversa_id": cid, "inicio": ms[0]["ts"].isoformat(sep=" "), "fim": ms[-1]["ts"].isoformat(sep=" "),
            "ano": ms[0]["ts"].year, "duracao_min": round((ms[-1]["ts"] - ms[0]["ts"]).total_seconds() / 60, 1),
            "n_mensagens": len(ms), "n_participantes": len(autores), "quem_abriu": ms[0]["autor"],
            "quem_fechou": ms[-1]["autor"], "quem_mais_falou": autores.most_common(1)[0][0],
            "participantes": ",".join(a for a, _ in autores.most_common()),
            "n_risadas": sum(m["tem_risada"] for m in ms), "n_midias": sum(m["tipo"] in
                ("imagem", "video", "audio", "figurinha", "gif", "video_recado") for m in ms),
            "n_com_conteudo": sum(m["tem_conteudo"] for m in ms),
        })
    return linhas


# --------------------------------------------------------------------- carga
def gravar(con, tabela: str, linhas: list) -> None:
    if not linhas:
        return
    colunas = list(linhas[0].keys())
    con.execute(f"DROP TABLE IF EXISTS {tabela}")
    con.execute(f"CREATE TABLE {tabela} ({', '.join(colunas)})")
    con.executemany(
        f"INSERT INTO {tabela} VALUES ({', '.join('?' * len(colunas))})",
        ([l[c] for c in colunas] for l in linhas),
    )


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    entrada = Path(sys.argv[1])
    saida = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "saida"
    saida.mkdir(parents=True, exist_ok=True)

    regras, pessoas = carregar_pessoas()
    apelidos = {p["apelido"].lower(): pid for pid, p in pessoas.items()}

    brutas = list(bronze(ler_texto(entrada)))
    msgs = [prata(b, regras, apelidos) for b in brutas]
    msgs = [m for m in msgs if m["autor"] != "_descartar"]
    for m in msgs:
        m.update(forma_do_texto(m))
    dinamica(msgs)
    for m in msgs:
        m.update(tempo(m))

    desconhecidos = Counter(m["autor_bruto"] for m in msgs if m["autor"] == "_desconhecido")
    if desconhecidos:
        print("AVISO: nomes sem regra em pessoas.json:", dict(desconhecidos))

    con = sqlite3.connect(saida / "didicos.db")
    gravar(con, "bronze_mensagens", [
        {"msg_id": b["msg_id"], "ts": b["ts"].isoformat(sep=" "), "autor_bruto": b["autor_bruto"], "corpo": b["corpo"]}
        for b in brutas])
    gravar(con, "prata_mensagens", [
        {"msg_id": m["msg_id"], "ts": m["ts"].isoformat(sep=" "), "autor": m["autor"], "autor_bruto": m["autor_bruto"],
         "tipo": m["tipo"], "subtipo": m["subtipo"], "texto": m["texto"], "editada": m["editada"]} for m in msgs])
    fora = {"corpo", "autor_bruto", "lista_mencoes"}
    gravar(con, "ouro_mensagens", [
        {k: (v.isoformat(sep=" ") if isinstance(v, datetime) else v) for k, v in m.items() if k not in fora}
        for m in msgs])
    gravar(con, "ouro_conversas", resumo_conversas(msgs))
    gravar(con, "pessoas", [{"autor": pid, **p} for pid, p in pessoas.items()])
    con.execute("CREATE INDEX IF NOT EXISTS i_ouro_ts ON ouro_mensagens(ts)")
    con.execute("CREATE INDEX IF NOT EXISTS i_ouro_conv ON ouro_mensagens(conversa_id)")
    con.commit()
    con.close()

    print(f"{len(brutas)} mensagens lidas, {len(msgs)} gravadas em {saida / 'didicos.db'}")
    print("Tipos:", dict(Counter(m["tipo"] for m in msgs).most_common()))


if __name__ == "__main__":
    main()
