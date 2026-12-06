#!/usr/bin/env python3
"""Confere os JSON que a IA gravou e carrega no didicos.db.

Uso:
    python3 didicos/etl/carregar_classificacao.py ANO [PASTA_DE_SAIDA]

Para cada lote em saida/lotes/ANO confere se existe o JSON correspondente em
saida/classificacao/ANO, se todos os blocos foram classificados e se os campos
fechados tem valores validos. Lista os lotes com problema (para rodar de novo)
e grava os bons nas tabelas:
    ouro_conversas_ia   uma linha por bloco (conversa ou parte de conversa)
    ouro_destaques_ia   mensagens destacadas (frases e acontecimentos)
    ouro_lugares_ia     lugares citados por bloco
"""
import json
import re
import sqlite3
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
TEMAS = {"role", "futebol", "outros_esportes", "trabalho_dinheiro", "relacionamento", "viagem",
         "politica_noticias", "zoeira", "comida_bebida", "saude", "tecnologia_jogos", "familia_vida",
         "nostalgia", "outro"}
TONS = {"zoeira", "carinhoso", "tenso", "empolgado", "reclamacao", "neutro"}
CABECALHO = re.compile(r"^### conversa=(\d+)(?: parte=(\S+))?", re.M)


def conferir(lote: Path, resposta: Path):
    """Devolve (objetos_validos, lista_de_problemas)."""
    texto = lote.read_text(encoding="utf-8")
    esperado = [(int(c), p or None) for c, p in CABECALHO.findall(texto)]
    ids_do_lote = set(int(x) for x in re.findall(r"^(\d+)\|", texto, re.M))
    if not resposta.exists():
        return [], ["sem resposta"]
    try:
        objetos = json.loads(resposta.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        return [], [f"JSON invalido: {e}"]
    problemas = []
    vistos = {(o.get("conversa_id"), o.get("parte") or None) for o in objetos}
    faltando = [e for e in esperado if e not in vistos]
    if faltando:
        problemas.append(f"{len(faltando)} de {len(esperado)} blocos sem classificacao")
    bons = []
    for o in objetos:
        if (o.get("conversa_id"), o.get("parte") or None) not in set(esperado):
            continue  # bloco inventado
        if o.get("tema") not in TEMAS:
            o["tema"] = "outro"
        if o.get("tom") not in TONS:
            o["tom"] = "neutro"
        o["destaques"] = [d for d in o.get("destaques") or [] if d.get("msg_id") in ids_do_lote]
        bons.append(o)
    return bons, problemas


def main() -> None:
    ano = sys.argv[1]
    saida = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "saida"
    conversas, destaques, lugares, ruins = [], [], [], []
    for lote in sorted((saida / "lotes" / ano).glob("lote_*.txt")):
        bons, problemas = conferir(lote, saida / "classificacao" / ano / (lote.stem + ".json"))
        if problemas:
            ruins.append((lote.stem, problemas))
        for o in bons:
            ev = o.get("evento") or {}
            chave = (o["conversa_id"], o.get("parte") or None)
            conversas.append((
                *chave, lote.stem, o["tema"], ",".join(o.get("temas_secundarios") or []), o["tom"],
                o.get("resumo"), o.get("memoravel"), ",".join(o.get("zoados") or []),
                ev.get("nome"), ev.get("tipo"), ev.get("fase"), ev.get("data"), ev.get("lugar"),
                ",".join(ev.get("quem_foi") or [])))
            destaques += [(d["msg_id"], *chave, d.get("tipo"), d.get("porque")) for d in o["destaques"]]
            lugares += [(*chave, l.get("nome"), l.get("tipo")) for l in o.get("lugares") or [] if l.get("nome")]

    con = sqlite3.connect(saida / "didicos.db")
    con.executescript("""
        CREATE TABLE IF NOT EXISTS ouro_conversas_ia (conversa_id, parte, lote, tema, temas_secundarios, tom,
            resumo, memoravel, zoados, evento_nome, evento_tipo, evento_fase, evento_data, evento_lugar,
            evento_quem_foi);
        CREATE TABLE IF NOT EXISTS ouro_destaques_ia (msg_id, conversa_id, parte, tipo, porque);
        CREATE TABLE IF NOT EXISTS ouro_lugares_ia (conversa_id, parte, nome, tipo);
    """)
    # recarrega so o ano pedido
    faixa = "(SELECT conversa_id FROM ouro_conversas WHERE ano = ?)"
    for tabela in ("ouro_conversas_ia", "ouro_destaques_ia", "ouro_lugares_ia"):
        con.execute(f"DELETE FROM {tabela} WHERE conversa_id IN {faixa}", (int(ano),))
    con.executemany(f"INSERT INTO ouro_conversas_ia VALUES ({','.join('?' * 15)})", conversas)
    con.executemany("INSERT INTO ouro_destaques_ia VALUES (?,?,?,?,?)", destaques)
    con.executemany("INSERT INTO ouro_lugares_ia VALUES (?,?,?,?)", lugares)
    con.commit()

    print(f"{ano}: {len(conversas)} blocos, {len(destaques)} destaques, {len(lugares)} lugares carregados")
    print(f"Lotes com problema: {len(ruins)}")
    for nome, problemas in ruins:
        print(" ", nome, "-", "; ".join(problemas))


if __name__ == "__main__":
    main()
