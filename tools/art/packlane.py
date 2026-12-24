# Cuts one baked lane into three layers that slide at their own speed: what stands behind the path, the path, and the ground in front of it.
# usage: packlane.py bake outdir manifest stage quality
import sys, json, os, numpy as np, cv2
from PIL import Image
from scipy.ndimage import label, find_objects
base, outd, man, st, q = sys.argv[1:6]; q = int(q)
raw = np.memmap(base + '.bin', np.uint8, 'r'); P = {}
for l in open(base + '.idx'):
    n, w, h, ox, oy, r, at = l.split(); w = int(w); h = int(h); at = int(at); P[n[len(st) + 1:]] = [np.array(raw[at:at + w * h * 4]).reshape(h, w, 4), float(ox), float(oy), float(r)]
def mend_img(a):   # square pinholes left by the tracer's coarse pass
    lab, n = label(a[..., 3] < 200); m = np.zeros(a.shape[:2], np.uint8); c = 0
    for i, sl in enumerate(find_objects(lab)):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h > 18 or w > 18: continue
        k = lab[sl] == i + 1
        if k.sum() >= 12 and k.mean() > .55: m[sl][k] = 255; c += 1
    if c: a = a.copy(); mm = cv2.dilate(m, np.ones((3, 3), np.uint8)); a[..., :3] = cv2.inpaint(np.ascontiguousarray(a[..., :3]), mm, 4, cv2.INPAINT_TELEA); a[..., 3] = np.where(m > 0, 255, a[..., 3])
    return a
def crown(a, R):   # a tree taller than the picture gets a rounded, leafy top in place of a straight cut
    top = a[2, :, 3] > 128; lab, n = label(top); al = a[..., 3].astype(np.float32); H, W = al.shape; ys = np.arange(H)[:, None]; done = 0; rng = np.random.default_rng(5)
    for sl in find_objects(lab):
        x0, x1 = sl[0].start, sl[0].stop; w = x1 - x0
        if w < 8 * R: continue
        e = int(w * .3); xs = np.arange(max(0, x0 - e), min(W, x1 + e)); t = np.abs((xs - (x0 + x1) / 2) / (w / 2)); g = min(.14 * w / R, 24)
        kx, ky, x, hi = [], [], xs[0] - 9., 0   # leaf tips and the gaps between them
        while x < xs[-1] + 12: kx.append(x); ky.append(rng.uniform(0, 2.5) if hi else rng.uniform(5, 11)); x += rng.uniform(2.2, 6.4) * R; hi ^= 1
        d = 2 + R * (g * np.where(t < 1, t ** 2.4, np.clip(1 - (t - 1) / .3, 0, 1)) + np.interp(xs, kx, ky) * np.clip((1.3 - t) / .3, 0, 1)); al[:, xs] *= np.clip((ys - d[None]) * .7 + .5, 0, 1); done += 1
    if not done: return a
    al = al.astype(np.uint8); k = int(90 * R); lab, n = label(al[:k] > 60)
    for i, sl in enumerate(find_objects(lab)):   # leaf tips cut loose
        if sl[0].stop < k and (lab[sl] == i + 1).sum() < 160 * R: al[sl][lab[sl] == i + 1] = 0
    a = a.copy(); a[..., 3] = al; print('crown', done); return a
pathZ = lambda x: 6 + 10 * np.sin(x * .0043) + 5 * np.sin(x * .011 + 1)
pathW = lambda x: 146 + 9 * np.sin(x * .013) + 6 * np.sin(x * .031 + 2) + np.where((x > 60) & (x < 560), 16, 0)
S17 = np.sin(np.radians(17)); far = lambda x: (pathZ(x) - pathW(x)) * S17; near = lambda x: (pathZ(x) + pathW(x)) * S17      # edges of the path, down from where feet touch
R = P['lane0'][3]; tiles = [mend_img(P[f'lane{i}'][0]) for i in range(5)]; step = [round((P[f'lane{i}'][1] - P['lane0'][1]) * R) for i in range(5)]
full = np.zeros((tiles[0].shape[0], step[4] + tiles[4].shape[1], 4), np.uint8)
for t, s in zip(tiles, step): full[:, s:s + t.shape[1]] = t
full = crown(full, R); H, W = full.shape[:2]; X0, Y0 = P['lane0'][1], P['lane0'][2]; X = X0 + (np.arange(W) + .5) / R; Y = (Y0 + (np.arange(H) + .5) / R)[:, None]
ef, en = cv2.blur(far(X)[None].astype(np.float32), (9, 1))[0], cv2.blur(near(X)[None].astype(np.float32), (9, 1))[0]
def cut(a, k): a = a.copy(); a[..., 3] = (a[..., 3] * np.clip(k, 0, 1)).astype(np.uint8); return a
EXT = 17
# behind: grass is folded down over the first strip of path, so nothing but grass shows when the layers part
ys = np.arange(H)[:, None]; fy = (ef[None] - 1.5 - Y0) * R; src = np.where(ys > fy, 2 * fy - ys, ys).astype(np.int32).clip(0, H - 1); back = full[src, np.arange(W)[None]]; back = cut(back, (ef[None] + EXT - Y) * R / 3)
path = cut(full, np.minimum((Y - ef[None]) * R / 2.2 + .5, (en[None] + EXT - Y) * R / 3)); front = cut(full, (Y - en[None]) * R / 2.2 + .5)
PAD = round(110 * R); back = np.concatenate([back[:, PAD - 1::-1], back, back[:, :-PAD - 1:-1]], 1)
out = {}
def tiled(name, im, x0, n):
    rows = np.where((im[..., 3] > 2).any(1))[0]; a, b = max(0, rows[0] - 1), min(H, rows[-1] + 2); w = -(-im.shape[1] // n)
    for i in range(n): t = im[a:b, i * w:i * w + w + 1]; out[f'{name}{i}'] = [t, x0 + i * w / R, Y0 + a / R]
tiled('back', back, X0 - 110, 5); tiled('path', path, X0, 5); tiled('front', front, X0, 5)
for k in ('bridgeb', 'bridgef'):
    if k not in P: continue
    a, ox, oy, _ = P[k]; m = a[..., 3] > 2; r = np.where(m.any(1))[0]; c = np.where(m.any(0))[0]; out[k] = [a[r[0]:r[-1] + 1, c[0]:c[-1] + 1], ox + c[0] / R, oy + r[0] / R]
WMAX = 2 * max(v[0].shape[1] for v in out.values()) + 3; x = y = rowh = 0; spots = {}
for k in sorted(out, key=lambda k: -out[k][0].shape[0]):
    h, w = out[k][0].shape[:2]
    if x + w > WMAX: x, y, rowh = 0, y + rowh + 3, 0
    spots[k] = (x, y); x += w + 3; rowh = max(rowh, h)
im = np.zeros((y + rowh, WMAX, 4), np.uint8); parts = {}
for k, (x, y) in spots.items(): a, ox, oy = out[k]; h, w = a.shape[:2]; im[y:y + h, x:x + w] = a; parts[k] = [x, y, w, h, round(ox, 2), round(oy, 2), round(w / R, 2), round(h / R, 2)]
f = f'{outd}/{st}_b.webp'; Image.fromarray(im, 'RGBA').save(f, 'WEBP', quality=q, method=5, alpha_quality=88, exact=False)
t = open(man).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1]); old['s'][st + '_b'] = {'w': im.shape[1], 'h': im.shape[0], 'p': parts}
open(man, 'w').write('/* made by tools/art/pack.py: where each piece sits in its picture */\nwindow.LVZ_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n'); print(st, im.shape, os.path.getsize(f) // 1024, 'KB')
