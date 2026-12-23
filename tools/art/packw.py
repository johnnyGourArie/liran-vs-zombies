"""Packs stages from ./stage3 into scripts for the game: python3 packw.py raw-folder out-folder [stage ...]"""
import sys, os, json, zlib, base64
import numpy as np
from pack3 import webp, planes, tri, fill
def read(fn):
    f = open(fn, 'rb'); h = list(map(int, f.readline().split())); W, H, nt, nv, ni, gv, gi, nl, ng, nf, nk, tn, tw, th = h; L = [list(map(float, f.readline().split())) for _ in range(7)]; fl = f.readline().split(); n = int(f.readline()); glow = []
    for _ in range(n): q = f.readline().split(); glow.append([float(q[0]), float(q[1]), float(q[2]), q[3].decode(), float(q[4]), float(q[5])])
    th_ = []
    for _ in range(nt): q = f.readline().split(); th_.append([q[0].decode()] + [int(float(x)) for x in q[1:]])
    g = lambda d, n: np.frombuffer(f.read(n * np.dtype(d).itemsize), d); r = dict(W=W, H=H, L=L, flags=[float(x) for x in fl], glow=glow, things=th_)
    r['p'] = g('<f4', nv * 3).reshape(-1, 3); r['uv'] = g('<f4', nv * 2).reshape(-1, 2); r['ix'] = g('<u4', ni); r['gp'] = g('<f4', gv * 3).reshape(-1, 3); r['gi'] = g('<u4', gi)
    for k, n in (('leaf', nl), ('grass', ng), ('flower', nf), ('fleaf', nk)): r[k] = g('<f4', n * 11).reshape(-1, 11)
    r['C'] = g('u1', W * H * 3).reshape(H, W, 3); r['T'] = [g('u1', tw * th * 3).reshape(th, tw, 3) for _ in range(tn)]; return r
def i16(a, k): return b''.join(planes(np.round(np.clip(a[:, i] * k, -32767, 32767)).astype('<i2')) for i in range(a.shape[1]))
def bits(b): 
    s = lambda c: np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - .055) * 255 + .5, 0, 255).astype(np.uint8)
    q = np.concatenate([np.clip(np.round(b[:, 3:6] * 127), -127, 127).astype(np.int8).view(np.uint8), np.clip(b[:, 7:8] * 255, 0, 255).astype(np.uint8), s(b[:, 8:11]), np.clip(b[:, 6:7] * 6, 0, 255).astype(np.uint8)], 1); return i16(b[:, 0:3], 8) + b''.join(planes(q[:, i].copy()) for i in range(8))
def tri32(ix):
    """like tri(), for lists that may hold more than 65536 points"""
    d = np.diff(ix.astype(np.int64), prepend=0); z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.uint32); b = z.view(np.uint8).reshape(-1, 4); return b''.join(b[:, i].tobytes() for i in range(3))
def pack(name, r, out, q=74, qg=70):
    ok = r['C'].sum(2) > 0; C = fill(r['C'], ok); c = webp(C, q); g = webp(np.concatenate(r['T'], 0), qg)
    b = i16(r['p'], 8) + b''.join(planes(np.round(np.clip(r['uv'][:, i], 0, 1) * 65535).astype('<u2')) for i in range(2)) + tri32(r['ix']) + i16(r['gp'], 8) + tri32(r['gi']) + bits(r['leaf']) + bits(r['grass']) + bits(r['flower']) + bits(r['fleaf']); z = zlib.compress(b, 9)[2:-4]
    meta = dict(n=[len(r['p']), len(r['ix']), len(r['gp']), len(r['gi']), len(r['leaf']), len(r['grass']), len(r['flower']), len(r['fleaf'])], L=[[round(x, 4) for x in q] for q in r['L']], f=r['flags'], glow=[[round(x, 2) if not isinstance(x, str) else x for x in q] for q in r['glow']], things=r['things'], tiles=len(r['T'])); e = lambda x: base64.b64encode(x).decode()
    s = "LVZ_W('%s',%s,'%s','%s','%s')\n" % (name, json.dumps(meta, separators=(',', ':')), e(c), e(g), e(z)); open(os.path.join(out, name + '.js'), 'w').write(s); print('%-8s props %dx%d %dk, ground %dk, shapes %dk = %dk' % (name, r['W'], r['H'], len(c) // 1024, len(g) // 1024, len(z) // 1024, len(s) // 1024))
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); names = sys.argv[3:] or sorted(x[:-5] for x in os.listdir(src) if x.endswith('.raw3'))
    for n in names: pack(n, read(os.path.join(src, n + '.raw3')), out)
