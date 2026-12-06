#!/usr/bin/env python3
"""Monta os dossies que a IA le para sugerir candidatos da votacao.

Uso:
    python3 didicos/etl/votacao.py ANO [PASTA_DE_SAIDA]

Le as tabelas ouro do didicos.db (inclusive as classificadas pela IA) e escreve em
saida/votacao/ANO um arquivo de texto por categoria:
    eventos.txt         role do ano: toda conversa ligada a um encontro
    lugares.txt         bar do ano: lugares aonde o grupo foi ou combinou de ir
    acontecimentos.txt  acontecimento do ano: conversas memoraveis e fatos marcantes
    frases.txt          frase do ano: falas destacadas e as que mais fizeram rir
"""
import sqlite3
import sys
from collections import defaultdict
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def main() -> None:
    ano = int(sys.argv[1])
    saida = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "saida"
    con = sqlite3.connect(saida / "didicos.db")
    con.row_factory = sqlite3.Row
    pasta = saida / "votacao" / str(ano)
    pasta.mkdir(parents=True, exist_ok=True)
    do_ano = "c.conversa_id IN (SELECT conversa_id FROM ouro_conversas WHERE ano = ?)"

    # ---- eventos
    linhas = []
    for r in con.execute(f"""
            SELECT c.*, k.inicio, k.n_mensagens, k.n_participantes FROM ouro_conversas_ia c
            JOIN ouro_conversas k USING (conversa_id)
            WHERE {do_ano} AND c.evento_nome IS NOT NULL ORDER BY k.inicio, c.parte""", (ano,)):
        linhas.append(
            f"conversa={r['conversa_id']} parte={r['parte'] or '-'} dia={r['inicio'][:10]} "
            f"msgs={r['n_mensagens']} pessoas={r['n_participantes']} memoravel={r['memoravel']}\n"
            f"  evento: {r['evento_nome']} | tipo={r['evento_tipo']} | fase={r['evento_fase']} | "
            f"data={r['evento_data']} | lugar={r['evento_lugar']} | quem_foi={r['evento_quem_foi'] or '?'}\n"
            f"  resumo: {r['resumo']}")
    (pasta / "eventos.txt").write_text("\n\n".join(linhas) + "\n", encoding="utf-8")
    n_eventos = len(linhas)

    # ---- lugares
    por_lugar = defaultdict(list)
    for r in con.execute(f"""
            SELECT l.nome, l.tipo, k.inicio, c.conversa_id, c.resumo, c.evento_fase
            FROM ouro_lugares_ia l JOIN ouro_conversas_ia c
              ON c.conversa_id = l.conversa_id AND IFNULL(c.parte,'') = IFNULL(l.parte,'')
            JOIN ouro_conversas k ON k.conversa_id = c.conversa_id
            WHERE {do_ano} AND l.tipo IN ('bar','restaurante') ORDER BY k.inicio""", (ano,)):
        por_lugar[r["nome"].strip()].append(r)
    linhas = []
    for nome, usos in sorted(por_lugar.items(), key=lambda x: -len(x[1])):
        dias = sorted({u["inicio"][:10] for u in usos})
        linhas.append(f"{nome} | tipo={usos[0]['tipo']} | citado em {len(usos)} blocos, {len(dias)} dias: "
                      + ", ".join(dias[:25]) + "\n" + "\n".join(
                          f"  - {u['inicio'][:10]} conversa={u['conversa_id']} ({u['evento_fase'] or 'sem evento'}): "
                          f"{u['resumo']}" for u in usos[:12]))
    (pasta / "lugares.txt").write_text("\n\n".join(linhas) + "\n", encoding="utf-8")
    n_lugares = len(linhas)

    # ---- acontecimentos
    linhas = []
    for r in con.execute(f"""
            SELECT c.*, k.inicio, k.n_mensagens, k.n_participantes FROM ouro_conversas_ia c
            JOIN ouro_conversas k USING (conversa_id)
            WHERE {do_ano} AND (c.memoravel >= 3 OR EXISTS (
                SELECT 1 FROM ouro_destaques_ia d WHERE d.conversa_id = c.conversa_id
                 AND IFNULL(d.parte,'') = IFNULL(c.parte,'') AND d.tipo = 'acontecimento'))
            ORDER BY k.inicio, c.parte""", (ano,)):
        fatos = con.execute("""
            SELECT d.msg_id, d.porque, m.autor, m.texto FROM ouro_destaques_ia d
            JOIN ouro_mensagens m USING (msg_id)
            WHERE d.conversa_id = ? AND IFNULL(d.parte,'') = ? AND d.tipo = 'acontecimento'""",
            (r["conversa_id"], r["parte"] or "")).fetchall()
        linhas.append(
            f"conversa={r['conversa_id']} parte={r['parte'] or '-'} dia={r['inicio'][:10]} tema={r['tema']} "
            f"msgs={r['n_mensagens']} pessoas={r['n_participantes']} memoravel={r['memoravel']}\n"
            f"  resumo: {r['resumo']}" + "".join(
                f"\n  fato msg={f['msg_id']} {f['autor']}: \"{' '.join((f['texto'] or '').split())[:300]}\" ({f['porque']})"
                for f in fatos))
    (pasta / "acontecimentos.txt").write_text("\n\n".join(linhas) + "\n", encoding="utf-8")
    n_acont = len(linhas)

    # ---- frases: destacadas pela IA + as que mais fizeram rir
    vistas, linhas = set(), []
    consulta = f"""
        SELECT m.msg_id, m.ts, m.autor, m.texto, m.risadas_recebidas, m.quem_riu, d.porque, m.conversa_id
        FROM ouro_destaques_ia d JOIN ouro_mensagens m USING (msg_id)
        JOIN ouro_conversas_ia c ON c.conversa_id = d.conversa_id AND IFNULL(c.parte,'') = IFNULL(d.parte,'')
        WHERE {do_ano} AND d.tipo = 'frase' ORDER BY m.ts"""
    for r in con.execute(consulta, (ano,)):
        vistas.add(r["msg_id"])
        linhas.append(f"msg={r['msg_id']} conversa={r['conversa_id']} {r['ts'][:16]} {r['autor']} "
                      f"risadas={r['risadas_recebidas']}: \"{' '.join((r['texto'] or '').split())[:300]}\" "
                      f"({r['porque']})")
    for r in con.execute("""
            SELECT msg_id, ts, autor, texto, risadas_recebidas, quem_riu, conversa_id FROM ouro_mensagens
            WHERE ano = ? AND risadas_recebidas >= 2 AND tipo = 'texto' AND n_palavras >= 2 ORDER BY ts""", (ano,)):
        if r["msg_id"] not in vistas:
            linhas.append(f"msg={r['msg_id']} conversa={r['conversa_id']} {r['ts'][:16]} {r['autor']} "
                          f"risadas={r['risadas_recebidas']}: \"{' '.join((r['texto'] or '').split())[:300]}\" "
                          f"(riram: {r['quem_riu']})")
    (pasta / "frases.txt").write_text("\n".join(linhas) + "\n", encoding="utf-8")

    print(f"{ano}: {n_eventos} blocos de evento, {n_lugares} lugares, {n_acont} acontecimentos, "
          f"{len(linhas)} frases -> {pasta}")


if __name__ == "__main__":
    main()
