#!/usr/bin/env python3
"""Prepara os lotes de texto que a IA le para classificar as conversas.

Uso:
    python3 didicos/etl/lotes.py ANO [PASTA_DE_SAIDA]

Le o didicos.db e escreve saida/lotes/ANO/lote_NNN.txt. Cada lote junta conversas
inteiras ate o limite de linhas; conversa grande demais e cortada em partes.
Mensagens sem informacao (figurinha, risada sozinha, apagada) ficam de fora.

Formato de cada linha:  msg_id|hora|autor|texto
"""
import sqlite3
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
LINHAS_POR_LOTE = 1100
MAX_CARACTERES = 1500    # textao maior que isso e cortado, para caber na leitura da IA
LINHAS_POR_PARTE = 350   # conversa maior que isso e cortada, para o tema ficar fiel
MARCA = {"imagem": "[imagem]", "video": "[video]", "audio": "[audio]", "gif": "[gif]",
         "video_recado": "[video]", "localizacao": "[localizacao]", "documento": "[documento]"}


def main() -> None:
    ano = int(sys.argv[1])
    saida = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "saida"
    con = sqlite3.connect(saida / "didicos.db")
    pasta = saida / "lotes" / str(ano)
    pasta.mkdir(parents=True, exist_ok=True)
    for velho in pasta.glob("lote_*.txt"):
        velho.unlink()

    conversas = con.execute(
        "SELECT conversa_id, inicio, participantes FROM ouro_conversas "
        "WHERE ano = ? AND n_com_conteudo >= 2 ORDER BY conversa_id", (ano,)).fetchall()

    blocos = []  # cada bloco = (cabecalho, linhas)
    for cid, inicio, participantes in conversas:
        linhas = []
        for msg_id, ts, autor, tipo, texto in con.execute(
                "SELECT msg_id, ts, autor, tipo, texto FROM ouro_mensagens WHERE conversa_id = ? "
                "AND so_risada = 0 AND tipo NOT IN ('figurinha','apagada','sistema','vazia','contato') "
                "ORDER BY msg_id", (cid,)):
            corpo = " ".join((texto or "").split())
            if len(corpo) > MAX_CARACTERES:
                corpo = corpo[:MAX_CARACTERES] + " [...cortado]"
            if tipo in MARCA:
                corpo = (MARCA[tipo] + " " + corpo).strip()
            if corpo:
                linhas.append(f"{msg_id}|{ts[11:16]}|{autor}|{corpo}")
        partes = [linhas[i:i + LINHAS_POR_PARTE] for i in range(0, len(linhas), LINHAS_POR_PARTE)]
        for n, parte in enumerate(partes, 1):
            sufixo = f" parte={n}/{len(partes)}" if len(partes) > 1 else ""
            blocos.append((f"### conversa={cid}{sufixo} inicio={inicio[:16]}", parte))

    lotes, atual, tamanho = [], [], 0
    for cab, linhas in blocos:
        if atual and tamanho + len(linhas) + 1 > LINHAS_POR_LOTE:
            lotes.append(atual)
            atual, tamanho = [], 0
        atual.append(cab + "\n" + "\n".join(linhas))
        tamanho += len(linhas) + 1
    if atual:
        lotes.append(atual)

    for i, lote in enumerate(lotes, 1):
        (pasta / f"lote_{i:03d}.txt").write_text("\n\n".join(lote) + "\n", encoding="utf-8")
    print(f"{ano}: {len(conversas)} conversas em {len(lotes)} lotes -> {pasta}")


if __name__ == "__main__":
    main()
