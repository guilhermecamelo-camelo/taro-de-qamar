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
# Cada boneco é centrado pelos pés, para as poses (normal, brinde) não darem salto de lado ao trocar.
def meio_dos_pes(x0, y0, x1, y1):
    base = alfa[y1 - max(4, (y1 - y0) // 10):y1, x0:x1].any(axis=0).nonzero()[0]
    return (base[0] + base[-1]) / 2
pes = [meio_dos_pes(*c) for c in caixas]
meia = max(max(p, (x1 - x0) - p) for p, (x0, _, x1, _) in zip(pes, caixas)) * escala
ALT, LARG = round(maior * escala), 2 * round(meia) + 2
print("escala", escala, "tamanho", LARG, ALT)
folha = Image.new("RGB", (LARG * 9, ALT * 2), (47, 122, 69))
for n, (nome, (x0, y0, x1, y1), pe) in enumerate(zip(IDS, caixas, pes)):
    rec = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    w, h = max(1, round((x1 - x0) * escala)), max(1, round((y1 - y0) * escala))
    rec = rec.resize((w, h), Image.LANCZOS)
    a = rec.getchannel("A").point(lambda v: 255 if v > 140 else 0)
    rec.putalpha(a)
    sp = Image.new("RGBA", (LARG, ALT), (0, 0, 0, 0))
    sp.paste(rec, (round(LARG / 2 - pe * escala), ALT - h))
    sp.save(f"{pasta}/{nome}.png", optimize=True)
    folha.paste(sp, ((n % 9) * LARG, (n // 9) * ALT), sp)
if len(sys.argv) > 2 and sys.argv[2] != "-": folha.save(sys.argv[2])
