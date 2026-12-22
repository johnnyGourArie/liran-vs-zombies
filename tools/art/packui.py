# Packs whole pictures (maps, shop) as they are. usage: packui.py bake outdir manifest quality
import sys, json, os, numpy as np
from PIL import Image
base, outd, man, q = sys.argv[1:5]; q = int(q); os.makedirs(outd, exist_ok=True); raw = np.memmap(base + '.bin', np.uint8, 'r'); M = {}
for l in open(base + '.idx'):
    n, w, h, ox, oy, r, at = l.split(); w = int(w); h = int(h); at = int(at); r = float(r); a = np.array(raw[at:at + w * h * 4]).reshape(h, w, 4); g = n.replace('/t', '').replace('/bg', ''); f = f'{outd}/{g}.webp'; Image.fromarray(a[..., :3]).save(f, 'WEBP', quality=q, method=5); M[g] = {'w': w, 'h': h, 'p': {'all': [0, 0, w, h, round(float(ox), 2), 0, round(w / r, 2), round(h / r, 2)]}}; print(g, (w, h), os.path.getsize(f) // 1024, 'KB')
t = open(man).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1]); old.setdefault('ui', {}).update(M)
for k in ('map', 'mapz'):
    if os.path.exists(f'out/{k}.json') and any(x.startswith(k) for x in M): old.setdefault('nodes', {})[k] = json.load(open(f'out/{k}.json'))
open(man, 'w').write('/* made by tools/art/pack.py: where each piece sits in its picture */\nwindow.LVZ_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n')
