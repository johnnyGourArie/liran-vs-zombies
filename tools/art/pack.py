# Trims baked pieces and packs them into one picture per character, plus a list of where everything is.
# usage: pack.py bake outdir manifest group-map-json quality
import sys, json, os, numpy as np
from PIL import Image
base, outd, man, key, q = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]); os.makedirs(outd, exist_ok=True)
raw = np.memmap(base + '.bin', np.uint8, 'r'); G = {}
for l in open(base + '.idx'):
    n, w, h, ox, oy, r, at = l.split(); w = int(w); h = int(h); at = int(at); a = np.array(raw[at:at + w * h * 4]).reshape(h, w, 4); al = a[..., 3] > 2; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    if not len(ys): print('empty', n); continue
    y0, y1, x0, x1 = max(0, ys[0] - 1), min(h, ys[-1] + 2), max(0, xs[0] - 1), min(w, xs[-1] + 2); g, p = n.split('/', 1); r = float(r)
    G.setdefault(g, []).append((p, a[y0:y1, x0:x1], float(ox) + x0 / r, float(oy) + y0 / r, r))
M = {}; tot = 0
for g, it in G.items():
    fade = g == 'ghost'
    it.sort(key=lambda t: -t[1].shape[0]); area = sum((a.shape[0] + 3) * (a.shape[1] + 3) for _, a, *_ in it); W = max(max(a.shape[1] for _, a, *_ in it) + 2, min(2040, int((area * 1.7) ** .5))); x = y = 0; rowh = 0; pos = []
    # shelves, first fit
    sh = []
    for p, a, ox, oy, r in it:
        hh, ww = a.shape[0] + 3, a.shape[1] + 3
        for s in sh:
            if s[1] >= hh and s[2] + ww <= W: pos.append((s[2], s[0])); s[2] += ww; break
        else: sh.append([y, hh, ww]); pos.append((0, y)); y += hh
    im = np.zeros((y, W, 4), np.uint8); parts = {}
    for (p, a, ox, oy, r), (X, Y) in zip(it, pos):
        a = a.copy()
        if fade and p == 'body': k = np.clip((a.shape[0] - np.arange(a.shape[0])) / (r * 34), 0, 1)[:, None]; a[..., 3] = (a[..., 3] * k).astype(np.uint8)
        im[Y:Y + a.shape[0], X:X + a.shape[1]] = a; parts[p] = [X, Y, a.shape[1], a.shape[0], round(ox, 2), round(oy, 2), round(a.shape[1] / r, 2), round(a.shape[0] / r, 2)]
    f = f'{outd}/{g}.webp'; Image.fromarray(im, 'RGBA').save(f, 'WEBP', quality=q, method=5, alpha_quality=92, exact=False); sz = os.path.getsize(f); tot += sz; M[g] = {'w': W, 'h': int(y), 'p': parts}
old = {}
if os.path.exists(man): t = open(man).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1])
old.setdefault(key, {}).update(M); open(man, 'w').write('/* made by tools/art/pack.py: where each piece sits in its picture */\nwindow.LVZ_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n'); print(len(M), 'pictures', tot // 1024, 'KB', 'list', os.path.getsize(man) // 1024, 'KB')
