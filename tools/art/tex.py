# Seamless textures for the interface: paper, silk (red and violet) and planks. usage: tex.py out.webp manifest
import sys, json, os, numpy as np
from PIL import Image
rng = np.random.default_rng(7)
def cloud(h, w, beta, ax=1, ay=1):   # repeating noise, made in the frequency domain
    f = np.fft.fftn(rng.normal(size=(h, w))); y = np.fft.fftfreq(h)[:, None] * h * ay; x = np.fft.fftfreq(w)[None] * w * ax; r = np.sqrt(x * x + y * y); r[0, 0] = 1; f = f / r ** beta; f[0, 0] = 0; a = np.real(np.fft.ifftn(f)); return (a - a.mean()) / a.std()
hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
def paper(n=384):
    a = cloud(n, n, 1.7); fib = cloud(n, n, .9, 1, .12) * .5 + cloud(n, n, .9, .12, 1) * .5; sp = rng.random((n, n)); c = np.repeat(hexa('f8e8bd')[None, None], n, 0).repeat(n, 1); c = c + a[..., None] * np.array([5, 6.5, 9]) + fib[..., None] * np.array([2.6, 3, 3.6]); c[sp > .9975] -= np.array([34, 40, 44]); return c
def silk(base, hi, n=192):
    y, x = np.mgrid[0:n, 0:n].astype(float); c = np.repeat(hexa(base)[None, None], n, 0).repeat(n, 1); pat = np.zeros((n, n))
    for cy, cx in ((n / 4, n / 4), (3 * n / 4, 3 * n / 4)):
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                dx, dy = x - cx + ox, y - cy + oy; r = np.hypot(dx, dy); an = np.arctan2(dy, dx) + np.pi / 2; k = np.abs(((an / (2 * np.pi) * 5) % 1) - .5) * 2; star = r < 26 * (.46 + .54 * k ** 1.6); ring = np.abs(r - 36) < 1.6; pat = np.maximum(pat, np.maximum(star * .9, ring * .7))
    dg = np.minimum(np.abs((x + y) % (n / 2) - n / 4), np.abs((x - y) % (n / 2) - n / 4)); far = pat == 0; lat = (dg < 1.1) * .0; pat = np.maximum(pat, lat * far)
    weave = ((x.astype(int) + y.astype(int)) % 4 < 2) * 3. - 1.5; c = c + (hexa(hi) - hexa(base)) * (pat * .42)[..., None] + weave[..., None] + cloud(n, n, 1.4)[..., None] * 3; return c
def wood(h=256, w=512):
    c = np.zeros((h, w, 3)); y, x = np.mgrid[0:h, 0:w].astype(float)
    for i in range(2):
        g = cloud(128, w, 1.2, 1, .10); b = hexa('8a5030') * (1 + (.06 if i else -.05)); yy = np.arange(128)[:, None]; ring = np.sin(yy * .28 + g * 2.6 + 9 * i); a = b + ring[..., None] * np.array([9, 6, 4]) + g[..., None] * np.array([7, 5, 3.4]); e = np.minimum(yy, 127 - yy); a *= (.52 + .48 * np.clip(e / 5, 0, 1))[..., None]; a += (np.exp(-((yy - 6) / 2.2) ** 2) * 16)[..., None]; c[i * 128:(i + 1) * 128] = a
        for nx in (24, 488): d = np.hypot(x[:128] - nx, y[:128] - 64); m = np.clip(6 - d, 0, 1)[..., None]; c[i * 128:(i + 1) * 128] = c[i * 128:(i + 1) * 128] * (1 - m) + np.array([54, 34, 30]) * m
    return c
T = {'paper': paper(), 'silk': silk('b3252d', 'e8646a'), 'silkz': silk('4a2a78', '9a72d0'), 'wood': wood()}; W = 384 + 512; H = 384 + 0; im = np.zeros((H, W, 3), np.uint8); pos = {'paper': (0, 0), 'wood': (384, 0), 'silk': (384, 256 - 64), 'silkz': (384 + 192, 192)}
pos = {'paper': (0, 0), 'silk': (384, 0), 'silkz': (576, 0), 'wood': (384, 192)}; H = 448; im = np.zeros((H, W, 3), np.uint8); parts = {}
for k, a in T.items(): x, y = pos[k]; h, w = a.shape[:2]; im[y:y + h, x:x + w] = np.clip(a, 0, 255); parts[k] = [x, y, w, h, 0, 0, w, h]
out, man = sys.argv[1:3]; Image.fromarray(im).save(out, 'WEBP', quality=90, method=5); t = open(man).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1]); old.setdefault('ui', {})['tex'] = {'w': W, 'h': H, 'p': parts}; open(man, 'w').write('/* made by tools/art/pack.py: where each piece sits in its picture */\nwindow.LVZ_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n'); print('tex', os.path.getsize(out) // 1024, 'KB')
