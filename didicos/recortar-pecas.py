# Recorta uma folha de peças soltas (fundo magenta) em PNGs transparentes.
# Uso: python3 recortar-pecas.py folha.png pasta nome1,nome2,... [vão mínimo entre peças, em px]
# As peças são lidas linha a linha, da esquerda para a direita.
import sys
import numpy as np
from PIL import Image

folha, pasta, nomes = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
VAO = int(sys.argv[4]) if len(sys.argv) > 4 else 45
im = np.array(Image.open(folha).convert("RGB")).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
fundo = (r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 70)
alfa = np.where(fundo, 0, 255).astype(np.uint8)

def faixas(v, vao, minimo=25):
    out, ini, vazio = [], None, 0
    for i, cheio in enumerate(list(v) + [False] * (vao + 1)):
        if cheio:
            if ini is None: ini = i
            fim, vazio = i + 1, 0
        elif ini is not None:
            vazio += 1
            if vazio > vao:
                if fim - ini >= minimo: out.append((ini, fim))
                ini = None
    return out

caixas = [(x0, y0, x1, y1) for (y0, y1) in faixas(alfa.any(axis=1), 12) for (x0, x1) in faixas(alfa[y0:y1].any(axis=0), VAO)]
assert len(caixas) == len(nomes), f"achei {len(caixas)} peças, esperava {len(nomes)}"
rgba = np.dstack([im.astype(np.uint8), alfa])
for nome, (x0, y0, x1, y1) in zip(nomes, caixas):
    ys = alfa[y0:y1, x0:x1].any(axis=1).nonzero()[0]
    Image.fromarray(rgba[y0 + ys[0]:y0 + ys[-1] + 1, x0:x1], "RGBA").save(f"{pasta}/{nome}.png", optimize=True)
    print(nome, x1 - x0, ys[-1] - ys[0] + 1)
