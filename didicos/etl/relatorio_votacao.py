#!/usr/bin/env python3
"""Junta os candidatos da votacao num arquivo so e grava no didicos.db.

Uso:
    python3 didicos/etl/relatorio_votacao.py ANO [PASTA_DE_SAIDA]

Le saida/votacao/ANO/candidatos_{role,bar,acontecimento,frase}.json (gravados pela IA),
confere cada fala contra ouro_mensagens e escreve candidatos_ANO.md. Tambem grava a
tabela ouro_candidatos (categoria, posicao, titulo, forca, delicado, detalhes em JSON).
"""
import json
import sqlite3
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CATEGORIAS = [("role", "Rolê do ano"), ("bar", "Bar do ano"),
              ("acontecimento", "Acontecimento do ano"), ("frase", "Frase do ano")]


def junta(texto):
    return " ".join((texto or "").split())


def main() -> None:
    ano = sys.argv[1]
    saida = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "saida"
    pasta = saida / "votacao" / ano
    con = sqlite3.connect(saida / "didicos.db")
    apelido = dict(con.execute("SELECT autor, apelido FROM pessoas"))
    nome = lambda a: apelido.get(a, a)
    nomes = lambda lista: ", ".join(nome(a) for a in lista or []) or "não identificado"

    def fala_ok(f):
        r = con.execute("SELECT autor, texto FROM ouro_mensagens WHERE msg_id = ?", (int(f["msg_id"]),)).fetchone()
        limpo = junta(f["texto"]).replace("[imagem] ", "").replace("[video] ", "")
        return bool(r) and r[0] == f["autor"] and limpo in junta(r[1])

    md, linhas_db, falhas = [f"# Didicos Awards {ano}: candidatos levantados do WhatsApp\n"], [], 0
    for chave, titulo in CATEGORIAS:
        candidatos = json.loads((pasta / f"candidatos_{chave}.json").read_text(encoding="utf-8"))
        md.append(f"\n## {titulo}\n")
        for i, c in enumerate(candidatos, 1):
            if chave == "frase":
                cab = f"\"{c['frase']}\" ({nome(c['autor'])}, {c['data']})"
                falas = [{"autor": c["autor"], "texto": c["frase"], "msg_id": c["msg_id"]}]
            else:
                cab = c.get("titulo") or c.get("nome")
                if c.get("data"):
                    cab += f" ({c['data']})"
                falas = c.get("falas") or []
            falhas += sum(not fala_ok(f) for f in falas)
            delicado = " [delicado]" if c.get("delicado") else ""
            md.append(f"### {i}. {cab}{delicado}\n")
            md.append(f"Força {c.get('forca')}/5: {c.get('porque', '')}\n")
            if chave == "role":
                md.append(f"- Lugar: {c.get('lugar')}\n- Quem foi: {nomes(c.get('quem_foi'))}")
            if chave == "bar":
                idas = c.get("idas_confirmadas") or []
                md.append(f"- Idas confirmadas: {len(idas)} (" + "; ".join(
                    f"{x['data']}: {nomes(x.get('quem'))}" for x in idas) + ")")
                md.append(f"- Dias em que foi só citado: {c.get('so_mencoes')}")
            if chave == "acontecimento":
                md.append(f"- Protagonistas: {nomes(c.get('protagonistas'))}")
            if chave == "frase":
                r = c.get("repeticoes") or {}
                md.append(f"- Tipo: {c.get('tipo')}\n- Contexto: {c.get('contexto')}\n- Reação: {c.get('reacao')}")
                md.append(f"- Repetições depois: {r.get('vezes')} vezes, por {nomes(r.get('por_quem'))}, até {r.get('ate')}")
            else:
                md.append(f"- História: {c.get('historia')}")
                for f in falas:
                    md.append(f"- {nome(f['autor'])}: \"{junta(f['texto'])}\"")
            if c.get("duvidas"):
                md.append(f"- Dúvidas: {c['duvidas']}")
            md.append("")
            linhas_db.append((int(ano), chave, i, cab, c.get("forca"), int(bool(c.get("delicado"))),
                              json.dumps(c, ensure_ascii=False)))

    (pasta / f"candidatos_{ano}.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    con.execute("CREATE TABLE IF NOT EXISTS ouro_candidatos (ano, categoria, posicao, titulo, forca, delicado, detalhes)")
    con.execute("DELETE FROM ouro_candidatos WHERE ano = ?", (int(ano),))
    con.executemany("INSERT INTO ouro_candidatos VALUES (?,?,?,?,?,?,?)", linhas_db)
    con.commit()
    print(f"{len(linhas_db)} candidatos em {pasta / f'candidatos_{ano}.md'}; falas que nao conferem: {falhas}")


if __name__ == "__main__":
    main()
