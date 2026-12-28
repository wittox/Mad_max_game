# L'icona dell'app: prende la scena vera (node prove/occhio.mjs <cartella> --w 1024 --h 1024 --q 1 icona, con OP = le misure qui sotto), le dà il colore del tramonto e la salva senza trasparenza.
# python3 prove/icona.py <foto.png> <uscita_1024.png> <uscita_512.png> ; python3 prove/icona.py op  stampa le misure da mettere in OP
import sys, json
OP = dict(auto=[-2.5, -17, 0.3], arco=[0.42, 11.3, 17.5, -1, 45, -1], apre=0.95, dopo=7, cam=[0, -30, 0.5], mira=[-1.0, 0, 8.2], fov=45.5, sole=[-0.05, 0.285, 0.23], sabbia=[[10.5, 5, 1.0, 0]])
if sys.argv[1] == 'op': print(json.dumps(OP)); sys.exit()
from PIL import Image, ImageFilter, ImageChops
G = [(0, (6, 3, 3)), (.16, (40, 12, 6)), (.34, (128, 38, 8)), (.52, (222, 92, 14)), (.70, (255, 152, 40)), (.88, (255, 214, 120)), (1, (255, 246, 214))]
def tinta(v, c):
    for (a, x), (b, y) in zip(G, G[1:]):
        if v <= b: return x[c] + (y[c] - x[c]) * (v - a) / (b - a)
    return G[-1][1][c]
def curva(v): return min(1, max(0, v * v * (3 - 2 * v) * .80 + v * .24 - .04))
def fai(p):
    a = Image.open(p).convert('RGB'); l = a.convert('L'); m = Image.merge('RGB', [l.point([int(tinta(curva(i / 255), c)) for i in range(256)]) for c in range(3)]); a = Image.blend(a, m, .72); w, h = a.size
    alone = a.point(lambda v: max(0, v - 190) * 3).filter(ImageFilter.GaussianBlur(w * .035)); a = ImageChops.screen(a, alone.point(lambda v: int(v * .55)))
    v = Image.new('L', (64, 64)); v.putdata([int(255 * max(.50, 1 - .50 * max(0, ((x - 31.5) / 40) ** 2 + ((y - 38) / 38) ** 2 - .35))) for y in range(64) for x in range(64)]); v = v.resize((w, h), Image.BICUBIC); return ImageChops.multiply(a, Image.merge('RGB', [v] * 3))
a = fai(sys.argv[1]); a.resize((1024, 1024), Image.LANCZOS).save(sys.argv[2], optimize=True)
if len(sys.argv) > 3: a.resize((512, 512), Image.LANCZOS).save(sys.argv[3], optimize=True)
