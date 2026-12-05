import sys, statistics
from PIL import Image, ImageDraw
F={ 'yuri':(128,95,150),'samuel':(135,85,140),'matheus':(128,95,100),'lucas':(120,60,110),'leonardo':(128,125,50),
'jayjay':(128,95,150),'fefe':(135,110,110),'todeschi':(128,110,170),'olavo':(130,110,130),'gabriel':(125,90,150),
'daniel-costa':(165,90,150),'daniel-lopes':(185,105,130),'guilherme':(128,110,170),'carmine':(140,100,170),
'cabula':(145,95,120),'arthur':(128,62,64),'marcos':(128,128,230)}
OUT=(26,20,32); HW=20; W,H=26,50
SHORTS=[(40,60,110),(90,60,40),(60,90,70),(110,40,50),(70,70,80),(200,170,90)]
def med(im,box):
    px=list(im.crop(box).getdata()); return tuple(int(statistics.median(p[i] for p in px)) for i in range(3))
sheet=Image.new('RGB',(9*W*5,2*H*5),(30,60,45))
for n,(name,(cx,cy,s)) in enumerate(sorted(F.items())):
    ph=Image.open(f'fotos/{name}.jpg').convert('RGB')
    h=s//2; box=(max(0,cx-h),max(0,cy-h),min(256,cx+h),min(256,cy+h))
    head=ph.crop(box).resize((HW,HW),Image.BOX).quantize(20,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB')
    skin=med(ph,(cx-s//10,cy,cx+s//10,cy+s//8))
    if max(skin)-min(skin)<18: skin=(224,172,140)
    sy=min(250,cy+int(s*.85)); shirt=med(ph,(max(0,cx-s//6),min(sy,240),min(256,cx+s//6),min(256,sy+12)))
    sp=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(sp)
    x0=3
    d.rectangle((x0-1,0,x0+HW,HW+1),fill=OUT)
    sp.paste(head,(x0,1))
    for (px,py) in [(x0-1,0),(x0+HW,0),(x0-1,HW+1),(x0+HW,HW+1),(x0,1),(x0+HW-1,1),(x0,HW),(x0+HW-1,HW)]:
        sp.putpixel((px,py),(0,0,0,0))
    d.rectangle((11,22,14,23),fill=skin)                       # pescoço
    d.rectangle((5,24,20,37),fill=OUT); d.rectangle((6,24,19,36),fill=shirt)   # tronco
    d.rectangle((2,24,5,33),fill=OUT); d.rectangle((3,25,4,31),fill=shirt); d.rectangle((3,32,4,33),fill=skin)  # braço esq
    d.rectangle((20,24,23,30),fill=OUT); d.rectangle((21,25,22,29),fill=shirt)  # braço dir dobrado
    d.rectangle((21,21,24,27),fill=OUT); d.rectangle((22,23,23,26),fill=(242,169,0)); d.rectangle((22,21,23,22),fill=(255,248,230))  # chope
    sh=SHORTS[n%len(SHORTS)]
    d.rectangle((5,37,20,43),fill=OUT); d.rectangle((6,37,19,42),fill=sh); d.rectangle((12,40,13,42),fill=OUT)
    d.rectangle((7,43,10,47),fill=skin); d.rectangle((15,43,18,47),fill=skin)
    d.rectangle((6,48,11,49),fill=OUT); d.rectangle((14,48,19,49),fill=OUT)   # chinelo
    sp.save(f'sprites/{name}.png')
    big=sp.resize((W*5,H*5),Image.NEAREST); sheet.paste(big,((n%9)*W*5,(n//9)*H*5),big)
sheet.save('/tmp/claude-0/s/305931556369/scratchpad/sprites.png')
