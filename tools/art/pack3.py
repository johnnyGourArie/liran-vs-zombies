"""Packs models from ./mesh into small scripts the game can load: python3 pack3.py raw-folder out-folder [name ...]
Each script holds three pictures (colour, bumps, material) and the triangles, squeezed and written as text, so it also works without a server."""
import sys, os, io, json, zlib, base64
import numpy as np
from PIL import Image
def webp(a, q, **k):
    b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
def planes(a, d=True):
    """difference from the vertex before, low bytes then high bytes"""
    a = np.asarray(a); u = a.dtype.itemsize; w = {1: np.uint8, 2: np.uint16}[u]; a = a.view(w); 
    if d: a = np.diff(a, prepend=w(0))
    b = a.astype(w).view(np.uint8).reshape(-1, u); return b''.join(b[:, i].tobytes() for i in range(u))
def read(fn):
    f = open(fn, 'rb'); h = f.readline().split(); W, H = int(h[0]), int(h[1]); sh = float(h[2]); nv, ni, nl, k = map(int, h[3:7]); parts = []
    for _ in range(k): t = f.readline().split(); parts.append((t[0].decode(), *map(int, t[1:])))
    g = lambda d, n: np.frombuffer(f.read(n * np.dtype(d).itemsize), d)
    p = g('<f4', nv * 3).reshape(-1, 3); n = g('<f4', nv * 3).reshape(-1, 3); uv = g('<f4', nv * 2).reshape(-1, 2); fc = g('u1', nv); ix = g('<u4', ni); lo = g('<u4', nl)
    C = g('u1', W * H * 3).reshape(H, W, 3); N = g('u1', W * H * 3).reshape(H, W, 3); M = g('u1', W * H * 3).reshape(H, W, 3); return dict(W=W, H=H, sh=sh, parts=parts, p=p, n=n, uv=uv, fc=fc, ix=ix, lo=lo, C=C, N=N, M=M)
def fill(a, ok):
    """spreads colour into the empty parts, so nothing hard-edged is left to squeeze"""
    import cv2
    a = a.astype(np.float32); w = ok.astype(np.float32); st = [(a * w[..., None], w)]
    while min(st[-1][1].shape) > 2: c, k = st[-1]; h = (max(1, k.shape[1] // 2), max(1, k.shape[0] // 2)); st.append((cv2.resize(c, h, interpolation=cv2.INTER_AREA), cv2.resize(k, h, interpolation=cv2.INTER_AREA)))
    c, k = st[-1]; cur = c / np.maximum(k, 1e-4)[..., None]
    for c, k in reversed(st[:-1]): up = cv2.resize(cur, (k.shape[1], k.shape[0]), interpolation=cv2.INTER_LINEAR).reshape(k.shape + (3,)); q = np.clip(k * 1.0, 0, 1)[..., None]; cur = np.where(q > .001, c / np.maximum(k, 1e-4)[..., None], up)
    a[~ok] = cur[~ok]; return np.clip(a + .5, 0, 255).astype(np.uint8)
def tri(ix):
    d = np.diff(ix.astype(np.int64), prepend=0); z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.uint16); return planes(z, False)
def pack(name, r, out, qc=80, qn=76, qm=60):
    b = b''.join(planes(np.round(np.clip(r['p'][:, i], -327, 327) * 100).astype('<i2')) for i in range(3)) + b''.join(planes(np.round(r['n'][:, i] * 127).astype('i1')) for i in range(3)) + b''.join(planes(np.round(np.clip(r['uv'][:, i], 0, 1) * 65535).astype('<u2')) for i in range(2)) + r['fc'].tobytes() + tri(r['ix']) + tri(r['lo'])
    ok = (r['C'].sum(2) > 0) | (np.abs(r['N'].astype(int) - 128).sum(2) > 0)
    for k in 'CNM': r[k] = fill(r[k], ok)
    W, H = r['W'], r['H']; m = np.asarray(Image.fromarray(r['M']).resize((max(1, W // 2), max(1, H // 2)), Image.BOX)); c = webp(r['C'], qc); n = webp(r['N'], qn); m = webp(m, qm); z = zlib.compress(b, 9)[2:-4]
    meta = dict(v=len(r['p']), i=len(r['ix']), l=len(r['lo']), sh=round(r['sh'], 6), parts={t[0]: t[1:] for t in r['parts']}); e = lambda x: base64.b64encode(x).decode()
    s = "LVZ_M('%s',%s,'%s','%s','%s','%s')\n" % (name, json.dumps(meta, separators=(',', ':')), e(c), e(n), e(m), e(z)); open(os.path.join(out, name + '.js'), 'w').write(s); print('%-10s %4dx%-4d colour %3dk bumps %3dk material %2dk mesh %3dk = %3dk' % (name, W, H, len(c) // 1024, len(n) // 1024, len(m) // 1024, len(z) // 1024, len(s) // 1024))
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); names = sys.argv[3:] or sorted(x[:-4] for x in os.listdir(src) if x.endswith('.raw'))
    for n in names: pack(n, read(os.path.join(src, n + '.raw')), out)
