# Recorta a folha de bonecos (grade 6x3, fundo magenta, ordem alfabética dos ids) em sprites/ID.png.
# Uso: python3 recortar-sprites.py folha.png [conferencia.png] [pasta] [escala]
# Sem pasta e escala: grava em sprites/ com 150 px de altura e mostra a escala usada.
# Para a folha com gorro: pasta sprites/gorro e a mesma escala da folha sem gorro, para os corpos baterem.
import sys
import numpy as np
from PIL import Image

IDS = ["arthur", "cabula", "carmine", "daniel-costa", "daniel-lopes", "fefe", "gabriel", "guilherme", "jayjay",
       "leonardo", "lucas", "marcos", "matheus", "olavo", "samuel", "todeschi", "yuri"]
ALT, LARG = 150, 96  # tamanho final: 50x32 na cena, que desenha em escala 3

im = np.array(Image.open(sys.argv[1]).convert("RGB")).astype(int)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
fundo = (r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 70)
alfa = np.where(fundo, 0, 255).astype(np.uint8)

def faixas(v, minimo):
    out, ini = [], None
    for i, cheio in enumerate(list(v) + [False]):
        if cheio and ini is None: ini = i
        if not cheio and ini is not None:
            if i - ini >= minimo: out.append((ini, i))
            ini = None
    return out

caixas = []
for (y0, y1) in faixas(alfa.any(axis=1), 60):
    for (x0, x1) in faixas(alfa[y0:y1].any(axis=0), 40):
        caixas.append((x0, y0, x1, y1))
assert len(caixas) == len(IDS), f"achei {len(caixas)} bonecos, esperava {len(IDS)}"

rgba = np.dstack([im.astype(np.uint8), alfa])
pasta = sys.argv[3] if len(sys.argv) > 3 else "sprites"
maior = max(y1 - y0 for (_, y0, _, y1) in caixas)
escala = float(sys.argv[4]) if len(sys.argv) > 4 else ALT / maior
ALT, LARG = round(maior * escala), round(max(x1 - x0 for (x0, _, x1, _) in caixas) * escala) + 2
print("escala", escala, "tamanho", LARG, ALT)
folha = Image.new("RGB", (LARG * 9, ALT * 2), (47, 122, 69))
for n, (nome, (x0, y0, x1, y1)) in enumerate(zip(IDS, caixas)):
    rec = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    w, h = max(1, round((x1 - x0) * escala)), max(1, round((y1 - y0) * escala))
    rec = rec.resize((w, h), Image.LANCZOS)
    a = rec.getchannel("A").point(lambda v: 255 if v > 140 else 0)
    rec.putalpha(a)
    sp = Image.new("RGBA", (LARG, ALT), (0, 0, 0, 0))
    sp.paste(rec, ((LARG - w) // 2, ALT - h))
    sp.save(f"{pasta}/{nome}.png", optimize=True)
    folha.paste(sp, ((n % 9) * LARG, (n // 9) * ALT), sp)
if len(sys.argv) > 2 and sys.argv[2] != "-": folha.save(sys.argv[2])
