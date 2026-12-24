# Disegna da zero tutte le texture del gioco (nessun file esterno). Uso: python3 strumenti/genera_texture.py
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), '..', 'dati'); R = np.random.default_rng(11)
N = 1024
fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None, :] * N
def spett(beta, lo=1, hi=1e9, ax=1, ay=1, n=N):
    gy = np.fft.fftfreq(n)[:, None] * n; gx = np.fft.fftfreq(n)[None, :] * n
    f = np.sqrt((gx * ax) ** 2 + (gy * ay) ** 2); f[0, 0] = 1
    a = f ** (-beta / 2) * (f >= lo) * (f <= hi); a[0, 0] = 0
    z = np.fft.ifft2(np.fft.fft2(R.normal(size=(n, n))) * a).real
    return z / z.std()
def n01(x, a=1, b=99): p, q = np.percentile(x, [a, b]); return np.clip((x - p) / (q - p), 0, 1)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def worley(c, wx=0, wy=0, n=N, jit=.95):
    # celle di Voronoi ripetibili: F1, F2, id
    px = R.random((c, c)) * jit + (1 - jit) / 2; py = R.random((c, c)) * jit + (1 - jit) / 2; idv = R.random((c, c))
    y, x = np.mgrid[0:n, 0:n] / n * c; x = (x + wx) % c; y = (y + wy) % c; ix = x.astype(int); iy = y.astype(int)
    f1 = np.full((n, n), 9.); f2 = f1.copy(); idd = np.zeros((n, n))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            jx = (ix + dx) % c; jy = (iy + dy) % c
            d = np.hypot(ix + dx + px[jy, jx] - x, iy + dy + py[jy, jx] - y); m = d < f1
            f2 = np.where(m, f1, np.minimum(f2, d)); idd = np.where(m, idv[jy, jx], idd); f1 = np.minimum(f1, d)
    return f1, f2, idd
def blur(a, s):
    f = np.sqrt(fx ** 2 + fy ** 2) / N; return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * f * s) ** 2)).real
def sassi(h, col, n, r0, r1, colori, alt=1.0, aff=.35):
    y, x = np.mgrid[-1:1:1j * 2, -1:1:1j * 2]
    for i in np.argsort(R.random(n)):
        r = r0 + (r1 - r0) * R.random() ** 3; k = int(r * 1.5) + 2; cx, cy = R.integers(0, N, 2); a = R.random() * 6.28; e = .62 + R.random() * .38
        yy, xx = np.mgrid[-k:k + 1, -k:k + 1]; u = (xx * np.cos(a) + yy * np.sin(a)) / r; v = (-xx * np.sin(a) + yy * np.cos(a)) / (r * e)
        d = (np.abs(u) ** 2.5 + np.abs(v) ** 2.5) ** (1 / 2.5) + .10 * np.sin(np.arctan2(v, u) * 3 + a * 5); dome = np.clip(1 - np.maximum(d, 0) ** 2.6, 0, 1) ** .6 * r * alt * (0.8 + .25 * (u * np.cos(a * 3) + v * np.sin(a * 3)))
        I = (cy + yy) % N; J = (cx + xx) % N; hh = h[I, J]; base = hh.mean(); nh = base - r * aff * alt + dome; m = (nh > hh) & (dome > 0)
        c = colori[R.integers(len(colori))] * (.8 + R.random() * .4)
        h[I, J] = np.where(m, nh, hh); q = col[I, J]; q[m] = c * (.92 + .16 * R.random((m.sum(), 1))); col[I, J] = q
def salva(nome, col, h, forza, occl=1.0):
    h = h - h.mean(); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * forza; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * forza
    l = np.sqrt(gx ** 2 + gy ** 2 + 1); nx = -gx / l; ny = -gy / l
    cav = np.clip(1 + (h - blur(h, 6)) / (h.std() + 1e-6) * .16 * occl, .45, 1.25); col = np.clip(col * cav[..., None], 0, 1)
    Image.fromarray((col * 255).astype('u1')).save(f'{OUT}/{nome}_c.webp', quality=80, method=6)
    st = np.concatenate([nx * .5 + .5, ny * .5 + .5, n01(h, .5, 99.5)], 1); Image.fromarray((np.clip(st, 0, 1) * 255).astype('u1'), 'L').convert('RGB').save(f'{OUT}/{nome}_n.webp', quality=58, method=6)
    print(nome, os.path.getsize(f'{OUT}/{nome}_c.webp') // 1024, os.path.getsize(f'{OUT}/{nome}_n.webp') // 1024, 'KB', col.mean((0, 1)).round(2))
C = lambda *a: np.array(a, float)
Y, X = np.mgrid[0:N, 0:N] / N

def t_sabbia():  # sabbia: increspature del vento + granelli (tile 3 m)
    w = blur(spett(3.2, 1, 40), 3) ; w /= w.std(); f = (Y * 17 + w * .42 + .25 * spett(3, 2, 12)) % 1
    rip = np.where(f < .66, sm(0, .66, f), sm(0, .34, 1 - f)); amp = .35 + .65 * n01(spett(3.4, 1, 6)); gr = spett(0.4, 60, 500)
    h = rip * 7.5 * amp + spett(2.2, 3, 200) * .7 + gr * .20
    col = C(.735, .535, .355) * (1 + .055 * n01(spett(2.4, 1, 60))[..., None] * 2 - .055) * (1 + (rip * amp - .3)[..., None] * .10) * (1 + gr[..., None] * .035)
    sc = R.random((N, N)); col[sc > .992] *= .62; col[sc < .006] *= 1.25
    salva('sabbia', col, h, .55, .5)

def t_terra():  # terra battuta: polvere compatta, crepe fini, ghiaia (tile 3 m)
    wx, wy = spett(3, 2, 30) * .10, spett(3, 2, 30) * .10; f1, f2, idd = worley(13, wx, wy); g1, g2, _ = worley(37, wx * 2, wy * 2)
    sec = sm(.35, .75, n01(spett(3, 1, 8))); cr = np.maximum(1 - sm(.0, .045, f2 - f1), .55 * (1 - sm(.0, .06, g2 - g1))) * sec
    h = spett(2.6, 2, 300) * 1.6 + (idd - .5) * 1.6 * sec - cr * 3.4 + spett(.6, 80, 500) * .28
    col = C(.565, .405, .285) * (1 + .11 * spett(2.6, 1, 120)[..., None] * .6) * (1 + .05 * spett(.5, 60, 500)[..., None]) * (1 - .45 * cr[..., None]) * (1 + (idd - .5)[..., None] * .07 * sec[..., None])
    P = [C(.50, .40, .32), C(.42, .32, .26), C(.60, .50, .40), C(.36, .29, .25), C(.55, .37, .27)]
    sassi(h, col, 5200, 1.6, 7, P, .75); sassi(h, col, 420, 6, 17, P, .55, .45)
    salva('terra', col, h, .60)

def t_asfalto():  # asfalto vecchio: pietrisco, crepe a pelle di coccodrillo, polvere negli avvallamenti (tile 4 m)
    f1, f2, idd = worley(118); sasso = np.clip(1 - f1 * 1.25, 0, 1) ** .5
    wx, wy = spett(3.2, 3, 60) * .10, spett(3.2, 3, 60) * .10; a1, a2, ia = worley(7, wx, wy); b1, b2, ib = worley(21, wx * .7, wy * .7)
    zona = sm(.52, .72, n01(spett(3, 1, 6))); crepe = np.maximum((1 - sm(.0, .030, a2 - a1)) * sm(.25, .5, n01(spett(3, 1, 8))), (1 - sm(.0, .055, b2 - b1)) * zona)
    usura = n01(spett(2.8, 1, 60)); h = sasso * 2.0 * (.55 + .45 * usura) + spett(2.8, 1, 60) * 1.1 - crepe * 5.5 + (ib - .5) * 1.3 * zona
    g = .235 + .06 * usura + (idd - .5) * .13 * (.4 + .6 * usura) + sasso * .05; col = np.stack([g * 1.03, g * .985, g * .93], -1)
    pol = np.clip(sm(.45, .9, n01(spett(3, 1, 30))) * .75 * (1 - sasso * .55) + crepe * .55, 0, 1)[..., None]; col = col * (1 - pol) + C(.50, .385, .28) * pol; col *= (1 - .55 * (crepe * (1 - pol[..., 0] * .6)))[..., None]
    salva('asfalto', col, h, .62)

def t_roccia():  # roccia: fratture a più scale, strati, vernice del deserto (tile 7 m)
    h = np.zeros((N, N)); wx, wy = spett(3, 1, 40), spett(3, 1, 40); tot = np.zeros((N, N))
    for c, a in ((5, 1.), (11, .55), (26, .26), (61, .11)):
        f1, f2, i = worley(c, wx * .16 * c / 7, wy * .10 * c / 7); h += a * (i * 9 + sm(0, .12, f2 - f1) * 5 + f1 * 3); tot += a * i
    strati = np.sin((Y * 14 + wx * .22) * 6.283) * .8 + np.sin((Y * 37 + wx * .35) * 6.283) * .45; h += strati + spett(1.9, 4, 400) * 1.1
    t = n01(tot + spett(2.2, 1, 80) * .25)[..., None]; col = C(.41, .245, .175) * (1 - t) + C(.60, .395, .275) * t
    col *= (1 + strati * .055)[..., None] * (1 + .07 * spett(1.4, 10, 500)[..., None]); vern = sm(.55, .9, n01(spett(2.6, 1, 60)))[..., None] * .45; col = col * (1 - vern) + C(.24, .16, .13) * vern
    salva('roccia', col, h, .34)

def t_maschere():  # maschere della carrozzeria: [ruggine | graffi | sporco]
    n = 1024
    rug = spett(2.1, 2, 400) + .55 * spett(3, 1, 12) + .35 * np.abs(spett(1.6, 12, 300)); rug = n01(rug)
    im = Image.new('F', (n, n), 0); d = ImageDraw.Draw(im)
    for i in range(900):
        x, y = R.integers(0, n, 2); l = 6 + 110 * R.random() ** 4; a = R.normal(0, .5) + (0 if R.random() < .75 else 1.57); v = .2 + .8 * R.random() ** 2; x2, y2 = x + np.cos(a) * l, y + np.sin(a) * l
        for ox in (-n, 0, n):
            for oy in (-n, 0, n): d.line([x + ox, y + oy, x2 + ox, y2 + oy], fill=float(v), width=1 if R.random() < .93 else 2)
    gra = np.clip(blur(np.array(im), .55) * 1.5, 0, 1)
    col_ = np.zeros((n, n))                                         # colature verticali
    for i in range(420):
        x, y = R.integers(0, n, 2); l = int(40 + 330 * R.random() ** 2); wd = 1 + R.random() * 4; jj = np.arange(l); xx = (x + np.cumsum(R.normal(0, .12, l))); p = (1 - jj / l) ** 1.2 * (.3 + .7 * R.random())
        for k in range(-8, 9): I = (y + jj) % n; J = (xx + k).astype(int) % n; col_[I, J] = np.maximum(col_[I, J], p * np.exp(-(k / wd) ** 2))
    spo = np.clip(n01(spett(2.3, 1, 300)) * .62 + col_ * .5, 0, 1)
    Image.fromarray((np.concatenate([rug, gra, spo], 1) * 255).astype('u1'), 'L').convert('RGB').save(f'{OUT}/lamiera.webp', quality=62, method=6); print('lamiera', os.path.getsize(f'{OUT}/lamiera.webp') // 1024)

def t_nuvole():  # nuvole di polvere: volume illuminato da destra e dall'alto, 4 varianti. canali: destra, alto, densità
    def sbuffo(M=128):
        g = np.fft.fftfreq(M) * M; gx, gy, gz = np.meshgrid(g, g, g, indexing='ij'); f = np.sqrt(gx ** 2 + gy ** 2 + gz ** 2); f[0, 0, 0] = 1
        a = f ** -1.95 * (f >= 2) * (f < 50); z = np.fft.ifftn(np.fft.fftn(R.normal(size=(M,) * 3)) * a).real; z /= z.std()
        u = np.linspace(-1, 1, M); x, y, w = np.meshgrid(u, u, u, indexing='ij'); b = np.zeros((M,) * 3)
        for i in range(9): c = R.normal(0, .23, 3); r = .24 + .2 * R.random(); b = np.maximum(b, 1 - np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (w - c[2]) ** 2) / r / 1.5)
        rr = np.sqrt(x ** 2 + y ** 2 + w ** 2); den = np.clip(b * 1.5 + z * .30 - .22, 0, 1) * sm(1, .72, rr); s = 9 / M * 2
        Tr = lambda ax, fl: np.exp(-(np.flip(np.cumsum(np.flip(den, ax), ax), ax) if fl else np.cumsum(den, ax)) * s * .75)
        vis = np.exp(-np.cumsum(den, 2) * s * 1.1); e = den * s * 1.1 * vis; al = e.sum(2)
        f = lambda L: (e * L).sum(2) / np.maximum(al, 1e-3)
        return f(Tr(0, True)).T[::-1], f(Tr(1, True)).T[::-1], np.clip(al, 0, 1).T[::-1]
    A = np.zeros((512, 512 * 3))
    for i in range(4):
        r, u, a = sbuffo(); y0, x0 = (i // 2) * 256, (i % 2) * 256
        for k, m in enumerate((n01(r, 2, 98), n01(u, 2, 98), a)): A[y0:y0 + 256, k * 512 + x0:k * 512 + x0 + 256] = np.array(Image.fromarray(m.astype('f4')).resize((256, 256), Image.BICUBIC))
    Image.fromarray((np.clip(A, 0, 1) * 255).astype('u1'), 'L').convert('RGB').save(f'{OUT}/sbuffi.webp', quality=82, method=6); print('sbuffi', os.path.getsize(f'{OUT}/sbuffi.webp') // 1024)

def t_cespugli():  # cespugli secchi: rami ricorsivi, 3 varianti con trasparenza
    S = 512; at = Image.new('RGBA', (S * 3, S), (92, 72, 50, 0))
    for v in range(3):
        g = Image.new('RGBA', (S * 2, S * 2), (92, 72, 50, 0)); d = ImageDraw.Draw(g)
        def ramo(x, y, a, l, w, k):
            if k == 0 or l < 7: return
            n = 4
            for i in range(n): x2 = x + np.cos(a) * l / n; y2 = y - np.sin(a) * l / n; t = R.random(); c = (int(100 + 62 * t - k * 7), int(80 + 48 * t - k * 6), int(56 + 34 * t - k * 5), 255); d.line([x, y, x2, y2], fill=c, width=max(2, int(w))); x, y = x2, y2; a += R.normal(0, .13)
            for i in range(2 + (R.random() < .55)): ramo(x, y, a + R.normal(0, .55) + (.12 if a < 1.57 else -.12) * -1, l * (.62 + R.random() * .24), w * .68, k - 1)
        for i in range(17 + v * 3): ramo(S + R.normal(0, 26), S * 2 - 4, 1.57 + R.normal(0, .72), 135 + R.random() * 115, 7 - v, 6)
        at.paste(g.resize((S, S), Image.LANCZOS), (v * S, 0))
    q = np.array(at); q[..., 3] = np.clip(q[..., 3].astype(int) * 1.6, 0, 255); Image.fromarray(q).save(f'{OUT}/cespugli.webp', quality=78, method=6, alpha_quality=40, exact=True); print('cespugli', os.path.getsize(f'{OUT}/cespugli.webp') // 1024)

def t_cieloalto():  # nuvole alte per il cielo
    c = spett(3.1, 1, 200, .8, 2.2, 512); Image.fromarray((n01(c) * 255).astype('u1'), 'L').convert('RGB').save(f'{OUT}/cielo.webp', quality=80, method=6); print('cielo', os.path.getsize(f'{OUT}/cielo.webp') // 1024)

def _fai(i):
    global R; R = np.random.default_rng(100 + i); TUTTE[i]()
TUTTE = [t_sabbia, t_terra, t_asfalto, t_roccia, t_maschere, t_nuvole, t_cespugli, t_cieloalto]
if __name__ == '__main__':  # una texture per processo
    from multiprocessing import Pool
    with Pool() as p: p.map(_fai, range(len(TUTTE)), 1)
