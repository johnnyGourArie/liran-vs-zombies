# Packs one baked stage into three pictures (a: sky and strips, b: the lane, g/gg: gate set) and adds them to the list.
# usage: packs.py bake outdir manifest stage quality glowfile
import sys, json, os, numpy as np
from PIL import Image
base, outd, man, st, q, gl = sys.argv[1:7]; q = int(q); os.makedirs(outd, exist_ok=True)
raw = np.memmap(base + '.bin', np.uint8, 'r'); P = {}
for l in open(base + '.idx'):
    n, w, h, ox, oy, r, at = l.split(); w = int(w); h = int(h); at = int(at)
    if n.startswith(st + '/'): P[n[len(st) + 1:]] = [np.array(raw[at:at + w * h * 4]).reshape(h, w, 4), float(ox), float(oy), float(r)]
if len(sys.argv) > 7 and os.path.exists(sys.argv[7] + '.idx'):   # a later bake of the gate pieces wins
    r2 = np.memmap(sys.argv[7] + '.bin', np.uint8, 'r')
    for l in open(sys.argv[7] + '.idx'):
        n, w, h, ox, oy, r, at = l.split(); w = int(w); h = int(h); at = int(at); P[n[len(st) + 1:]] = [np.array(r2[at:at + w * h * 4]).reshape(h, w, 4), float(ox), float(oy), float(r)]
def trim(k, wide):   # wide pieces repeat sideways, so only their empty top and bottom may go
    a, ox, oy, r = P[k]; al = a[..., 3] > 2; ys = np.where(al.any(1))[0]; y0, y1 = max(0, ys[0] - 1), min(a.shape[0], ys[-1] + 2); x0, x1 = 0, a.shape[1]
    if not wide: xs = np.where(al.any(0))[0]; x0, x1 = max(0, xs[0] - 1), min(a.shape[1], xs[-1] + 2)
    P[k] = [a[y0:y1, x0:x1], ox + x0 / r, oy + y0 / r, r]
import cv2
from scipy.ndimage import label, find_objects
def mend(k):   # square pinholes left by the tracer's coarse pass
    a, ox, oy, r = P[k]; lab, n = label(a[..., 3] < 200); m = np.zeros(a.shape[:2], np.uint8); c = 0
    for i, sl in enumerate(find_objects(lab)):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h > 18 or w > 18: continue
        q = lab[sl] == i + 1
        if q.sum() >= 12 and q.mean() > .55: m[sl][q] = 255; c += 1
    if c: a = a.copy(); mm = cv2.dilate(m, np.ones((3, 3), np.uint8)); a[..., :3] = cv2.inpaint(np.ascontiguousarray(a[..., :3]), mm, 4, cv2.INPAINT_TELEA); a[..., 3] = np.where(m > 0, 255, a[..., 3]); P[k] = [a, ox, oy, r]
    return c
mended = sum(mend(k) for k in P if k in ('far', 'mid', 'near', 'fore') or k.startswith('lane'))
for k in P: trim(k, k in ('sky', 'far', 'mid', 'near', 'fore') or k.startswith('lane'))
def save(name, spots, qual):
    W = max(x + P[k][0].shape[1] for k, x, y in spots); H = max(y + P[k][0].shape[0] for k, x, y in spots); im = np.zeros((H, W, 4), np.uint8); parts = {}
    for k, x, y in spots:
        a, ox, oy, r = P[k]; h, w = a.shape[:2]; im[y:y + h, x:x + w] = a; parts[k[2:] if k.startswith('g_') else k] = [x, y, w, h, round(ox, 2), round(oy, 2), round(w / r, 2), round(h / r, 2)]
    f = f'{outd}/{st}_{name}.webp'; Image.fromarray(im, 'RGBA').save(f, 'WEBP', quality=qual, method=5, alpha_quality=90, exact=False); return {'w': W, 'h': H, 'p': parts}, os.path.getsize(f)
M = {}; tot = 0; sp = []; y = 0
for k in ('sky', 'far', 'mid', 'near', 'fore'): sp.append((k, 0, y)); y += P[k][0].shape[0] + 3
M[st + '_a'], s = save('a', sp, q); tot += s
tw = P['lane0'][0].shape[1] + 3; th = max(P[f'lane{i}'][0].shape[0] for i in range(5)) + 3; sp = [(f'lane{i}', (i % 2) * tw, (i // 2) * th) for i in range(5)] + [('bridgef', tw, 2 * th)]
M[st + '_b'], s = save('b', sp, q); tot += s
for pre, nm in (('', 'g'), ('g_', 'gg')):
    if pre + 'gate' not in P: continue
    g, t, r, f, b, o = [P[pre + k][0] for k in ('gate', 'tower', 'rail', 'bellframe', 'bell', 'portal')]; x1 = max(g.shape[1], 0) + 3; x2 = x1 + o.shape[1] + 3; sp = [(pre + 'gate', 0, 0), (pre + 'portal', x1, 0), (pre + 'tower', x2, 0), (pre + 'rail', x2, t.shape[0] + 3), (pre + 'bellframe', x2 + max(t.shape[1], r.shape[1]) + 3, 0), (pre + 'bell', x2 + max(t.shape[1], r.shape[1]) + 3, f.shape[0] + 3)]
    M[st + '_' + nm], s = save(nm, sp, min(92, q + 6)); tot += s
glow = [[int(float(a)), int(float(b)), '#' + c, int(float(d))] for a, b, c, d in (l.split() for l in open(gl))] if os.path.exists(gl) else []
t = open(man).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1]); old.setdefault('s', {}).update(M); old.setdefault('glow', {})[st] = glow
open(man, 'w').write('/* made by tools/art/pack.py: where each piece sits in its picture */\nwindow.LVZ_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n'); print(st, 'mended', mended, {k: (v['w'], v['h']) for k, v in M.items()}, tot // 1024, 'KB')
