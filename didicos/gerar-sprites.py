# Gera os bonecos em pixel art (sprites/ID.png, 26x50) a partir das características de cada um.
# Uso: python3 gerar-sprites.py [folha.png]   (a folha opcional mostra todos ampliados)
import sys
from PIL import Image, ImageDraw

OUT = (26, 20, 32)
PELE = {"clara": (240, 194, 160), "media": (222, 168, 128), "morena": (196, 140, 100)}
CAB = {"preto": (36, 28, 30), "castanho": (84, 54, 36), "claro": (140, 96, 58), "ruivo": (176, 88, 40), "loiro": (232, 208, 130)}
SHORTS = [(40, 60, 110), (90, 60, 40), (60, 90, 70), (110, 40, 50), (70, 70, 80), (200, 170, 90)]

# cabelo: curto | cacheado | topete | ondulado | raspado     barba: cheia | rala | bigode | cavanhaque | bigode-rala | nada
# oculos: sol | grau | roxo     chapeu: bone | boina     roupa: camiseta | terno | moletom | jaqueta
T = {
 "arthur":       dict(pele="clara", cor="castanho", cabelo="curto", barba="rala", roupa="jaqueta", c1=(30, 30, 36), c2=(60, 60, 66), calca=(110, 115, 80)),
 "cabula":       dict(pele="clara", cor="castanho", cabelo="ondulado", barba="rala", roupa="terno", c1=(40, 70, 130), c2=None),
 "carmine":      dict(pele="clara", cor="claro", cabelo="cacheado", barba="cheia", chapeu="boina", cchapeu=(110, 40, 50), roupa="terno", c1=(40, 36, 44), c2=None),
 "daniel-costa": dict(pele="clara", cor="castanho", cabelo="raspado", barba="nada", roupa="terno", c1=(50, 70, 120), c2=(40, 40, 70)),
 "daniel-lopes": dict(pele="clara", cor="castanho", cabelo="ondulado", barba="bigode", roupa="moletom", c1=(50, 70, 110), c2=(30, 30, 36)),
 "fefe":         dict(pele="media", cor="loiro", cabelo="topete", barba="cheia", cbarba="castanho", oculos="roxo", roupa="camiseta", c1=(70, 66, 64)),
 "gabriel":      dict(pele="clara", cor="castanho", cabelo="curto", barba="cavanhaque", roupa="camiseta", c1=(214, 160, 170), listras=(240, 220, 225)),
 "guilherme":    dict(pele="clara", cor="preto", cabelo="ondulado", barba="bigode", roupa="camiseta", c1=(30, 30, 34)),
 "jayjay":       dict(pele="clara", cor="preto", cabelo="topete", barba="bigode-rala", roupa="jaqueta", c1=(24, 24, 28), c2=(200, 200, 205), brilho=True),
 "leonardo":     dict(pele="clara", cor="ruivo", cabelo="curto", barba="cheia", oculos="grau", roupa="moletom", c1=(28, 28, 32), c2=(60, 60, 66)),
 "lucas":        dict(pele="clara", cor="preto", cabelo="ondulado", barba="nada", roupa="camiseta", c1=(120, 120, 124), camera=True, tattoo=True),
 "marcos":       dict(pele="clara", cor="castanho", cabelo="topete", barba="bigode-rala", fone=True, roupa="camiseta", c1=(60, 66, 76)),
 "matheus":      dict(pele="media", cor="preto", cabelo="cacheado", barba="rala", roupa="jaqueta", c1=(40, 90, 190), c2=(245, 245, 245)),
 "olavo":        dict(pele="clara", cor="ruivo", cabelo="curto", barba="cheia", roupa="terno", c1=(30, 36, 60), c2=(40, 130, 100)),
 "samuel":       dict(pele="clara", cor="castanho", cabelo="cacheado", barba="cheia", oculos="sol", roupa="terno", c1=(30, 34, 50), c2=(50, 50, 60)),
 "todeschi":     dict(pele="clara", cor="preto", cabelo="curto", barba="cheia", chapeu="bone", cchapeu=(240, 236, 226), roupa="camiseta", c1=(30, 30, 34)),
 "yuri":         dict(pele="clara", cor="preto", cabelo="curto", barba="cavanhaque", oculos="sol", roupa="camiseta", c1=(245, 245, 245), gola=True),
}

def tom(c, f): return tuple(max(0, min(255, int(v * f))) for v in c)
def mix(a, b, k): return tuple(int(a[i] * (1 - k) + b[i] * k) for i in range(3))

def boneco(t, n):
    sp = Image.new("RGBA", (26, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(sp)
    R = lambda x0, y0, x1, y1, c: d.rectangle((x0, y0, x1, y1), fill=c)
    P = lambda x, y, c: sp.putpixel((x, y), c + (255,) if c else (0, 0, 0, 0))
    pele = PELE[t["pele"]]; sombra = tom(pele, .86); cab = CAB[t["cor"]]; cabL = tom(cab, 1.25)
    barba = CAB[t.get("cbarba", t["cor"])]

    # ---------- corpo ----------
    c1 = t["c1"]; c2 = t.get("c2"); roupa = t["roupa"]
    R(11, 20, 14, 23, sombra)
    R(5, 23, 20, 37, OUT); R(6, 24, 19, 36, c1)
    R(2, 24, 5, 34, OUT); R(3, 25, 4, 31, c1); R(3, 32, 4, 33, pele)
    R(20, 24, 23, 31, OUT); R(21, 25, 22, 30, c1)
    if roupa == "camiseta":
        R(3, 29, 4, 31, pele); R(21, 29, 22, 30, pele)  # manga curta
        if t.get("tattoo"): P(3, 30, (60, 70, 90)); P(22, 29, (60, 70, 90))
        R(10, 24, 15, 24, sombra)
        if t.get("gola"): R(9, 24, 10, 25, tom(c1, .85)); R(15, 24, 16, 25, tom(c1, .85)); R(11, 24, 14, 25, pele)
        if t.get("listras"):
            for x in range(7, 20, 3): R(x, 25, x, 36, t["listras"])
    elif roupa == "terno":
        R(10, 24, 15, 31, (245, 245, 245))
        for i in range(4): P(9 - 0, 24 + i, tom(c1, .75)); P(16, 24 + i, tom(c1, .75))
        P(10, 28, c1); P(15, 28, c1); P(10, 29, c1); P(15, 29, c1); R(10, 30, 15, 31, c1); R(11, 30, 14, 30, (245, 245, 245))
        if c2: R(12, 25, 13, 31, c2); P(12, 24, tom(c2, 1.3)); P(13, 24, tom(c2, 1.3))
        P(12, 34, tom(c1, .7))
    elif roupa == "moletom":
        R(9, 24, 16, 25, c2 or tom(c1, .8)); P(11, 26, (230, 230, 230)); P(14, 26, (230, 230, 230)); P(11, 27, (230, 230, 230)); P(14, 27, (230, 230, 230))
        R(9, 32, 16, 35, tom(c1, .8))
    elif roupa == "jaqueta":
        R(10, 24, 15, 36, c2 or (240, 240, 240)); R(10, 24, 15, 24, sombra)
        if t.get("brilho"):
            for (x, y) in [(7, 27), (8, 31), (18, 26), (17, 33), (7, 34), (18, 30)]: P(x, y, (210, 210, 220))
    for y in range(26, 36, 3): P(19, y, tom(c1, .8))
    # chope na mão direita
    R(21, 20, 24, 27, OUT); R(22, 23, 23, 26, (242, 169, 0)); R(22, 21, 23, 22, (255, 248, 230)); R(21, 28, 22, 29, pele)
    if t.get("camera"): R(9, 28, 15, 32, OUT); R(10, 29, 14, 31, (150, 150, 156)); R(11, 29, 13, 31, (40, 40, 46)); P(12, 30, (120, 160, 220)); R(12, 24, 12, 27, (40, 40, 46))
    # pernas
    sh = t.get("calca") or SHORTS[n % len(SHORTS)]
    R(5, 37, 20, 43, OUT); R(6, 37, 19, 42, sh); R(12, 40, 13, 42, OUT); R(6, 37, 19, 37, tom(sh, .8))
    if t.get("calca") or roupa == "terno":
        cal = t.get("calca") or tom(c1, .9)
        R(6, 37, 19, 47, cal); R(12, 40, 13, 47, OUT); R(5, 43, 5, 47, OUT); R(20, 43, 20, 47, OUT)
        R(5, 48, 11, 49, OUT); R(14, 48, 20, 49, OUT)
    else:
        R(7, 43, 10, 47, pele); R(15, 43, 18, 47, pele); R(6, 48, 11, 49, OUT); R(14, 48, 19, 49, OUT)

    # ---------- cabeça (4..21 x 3..20) ----------
    R(4, 4, 21, 19, OUT); R(5, 3, 20, 20, OUT); R(5, 4, 20, 19, pele)
    R(19, 6, 20, 19, sombra); R(6, 19, 20, 19, sombra)
    R(3, 10, 3, 13, OUT); R(22, 10, 22, 13, OUT); P(4, 11, pele); P(4, 12, pele); P(21, 11, sombra); P(21, 12, sombra)  # orelhas
    # barba (antes da boca)
    b = t["barba"]
    if b == "cheia":
        R(5, 13, 6, 19, barba); R(19, 13, 20, 19, barba); R(7, 15, 18, 19, barba); R(8, 14, 17, 14, barba); P(5, 12, barba); P(20, 12, barba)
    if b in ("rala", "bigode-rala"):
        r_ = mix(pele, barba, .35)
        R(5, 14, 6, 19, r_); R(19, 14, 20, 19, r_); R(7, 17, 18, 19, r_)
    if b in ("bigode", "bigode-rala", "cavanhaque"): R(9, 14, 16, 14, barba); P(8, 15, barba); P(17, 15, barba)
    if b == "cavanhaque": R(10, 17, 15, 19, barba); P(9, 15, barba); P(16, 15, barba); P(9, 16, barba); P(16, 16, barba)
    # boca e nariz
    R(11, 16, 14, 16, (150, 60, 60) if b != "cheia" else (236, 220, 210)); P(12, 13, sombra); P(13, 13, sombra)
    # olhos
    for x in (8, 15):
        R(x, 10, x + 1, 11, (255, 255, 255)); R(x + 1, 10, x + 1, 11, (30, 24, 30)); R(x, 8, x + 2, 8, tom(cab, .8))
    o = t.get("oculos")
    if o == "sol": R(6, 9, 11, 12, (20, 20, 24)); R(14, 9, 19, 12, (20, 20, 24)); R(4, 10, 21, 10, (20, 20, 24)); P(7, 10, (120, 120, 130)); P(15, 10, (120, 120, 130))
    if o in ("grau", "roxo"):
        arm = (50, 40, 40) if o == "grau" else (90, 60, 130)
        for x0 in (6, 14):
            R(x0, 9, x0 + 5, 9, arm); R(x0, 12, x0 + 5, 12, arm); R(x0, 9, x0, 12, arm); R(x0 + 5, 9, x0 + 5, 12, arm)
            if o == "roxo": R(x0 + 1, 10, x0 + 4, 11, (170, 130, 210)); P(x0 + 3, 10, (40, 30, 50))
        R(12, 10, 13, 10, arm); P(5, 10, arm); P(20, 10, arm)
    # cabelo
    c = t["cabelo"]
    if c == "raspado":
        k = mix(pele, cab, .45); R(5, 3, 20, 5, k); R(5, 6, 5, 8, k); R(20, 6, 20, 8, k); R(6, 2, 19, 2, OUT)
    else:
        R(5, 2, 20, 6, cab); R(4, 4, 5, 9, cab); R(20, 4, 21, 9, cab); R(6, 1, 19, 1, OUT); R(4, 2, 4, 3, OUT); R(21, 2, 21, 3, OUT)
        R(7, 3, 12, 3, cabL)
        if c == "curto": R(6, 7, 8, 7, cab); R(17, 7, 19, 7, cab)
        if c == "ondulado": R(6, 7, 11, 7, cab); R(13, 7, 14, 8, cab); R(16, 7, 19, 7, cab); P(9, 8, cab); P(18, 8, cab); R(8, 0, 17, 1, cab); R(8, 0, 17, 0, OUT); R(9, 1, 16, 1, cab)
        if c == "topete": R(8, -0, 19, 1, cab); R(10, 0, 18, 0, cab); R(12, 1, 17, 1, cabL); R(6, 7, 7, 7, cab); R(18, 7, 19, 7, cab); P(4, 8, None); P(4, 9, None); R(4, 7, 4, 9, mix(pele, cab, .5)); R(21, 7, 21, 9, mix(pele, cab, .5))
        if c == "cacheado":
            R(4, 1, 21, 6, cab); R(3, 3, 4, 9, cab); R(21, 3, 22, 9, cab)
            for x in range(4, 22, 3): R(x, 0, x + 1, 0, cab); P(x + 1, 3, cabL); P(x, 5, tom(cab, .75))
            for x in range(6, 20, 3): R(x, 7, x + 1, 7, cab)
    h = t.get("chapeu")
    if h:
        ch = t["cchapeu"]
        R(4, 1, 21, 5, OUT); R(5, 2, 20, 5, ch); R(6, 1, 19, 1, ch); R(6, 0, 19, 0, OUT)
        if h == "bone": R(3, 6, 22, 7, OUT); R(4, 6, 21, 6, tom(ch, .85)); R(11, 3, 14, 4, tom(ch, .8))
        if h == "boina": R(2, 5, 12, 6, OUT); R(3, 5, 11, 5, tom(ch, .8)); P(12, 0, tom(ch, 1.3))
    if t.get("fone"):
        R(4, 0, 21, 1, (30, 30, 34)); R(2, 8, 4, 14, (30, 30, 34)); R(21, 8, 23, 14, (30, 30, 34)); R(3, 2, 4, 7, (30, 30, 34)); R(21, 2, 22, 7, (30, 30, 34)); P(3, 11, (150, 150, 160)); P(22, 11, (150, 150, 160))
    return sp

nomes = sorted(T)
folha = Image.new("RGB", (9 * 26 * 6, 2 * 50 * 6), (47, 122, 69))
for n, nome in enumerate(nomes):
    sp = boneco(T[nome], n); sp.save(f"sprites/{nome}.png")
    g = sp.resize((26 * 6, 50 * 6), Image.NEAREST); folha.paste(g, ((n % 9) * 156, (n // 9) * 300), g)
if len(sys.argv) > 1: folha.save(sys.argv[1])
