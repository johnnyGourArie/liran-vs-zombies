# Turns the drawn title words in masks/ into distance fields that logo.cpp can sculpt. Slime is added under the second word.
import numpy as np, random
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt
random.seed(5)
for n in ('liran', 'zombies', 'vs'):
    im = Image.open(f'masks/m_{n}.png').convert('L'); a = np.array(im) > 127
    if n == 'zombies':
        d = ImageDraw.Draw(im); ys, xs = np.where(a); last = -99
        for x in sorted(random.sample(range(xs.min() + 20, xs.max() - 20), 26)):
            c = np.where(a[:, x])[0]
            if x - last < 44 or not len(c) or c[-1] < np.percentile(ys, 90): continue
            y = c[-1]; l = random.randint(16, 58); w = random.randint(7, 11); d.line([(x, y - 14), (x, y + l)], fill=255, width=w); d.ellipse([x - w * .72, y + l - w * .8, x + w * .72, y + l + w * .9], fill=255); last = x
        a = np.array(im) > 127
    s = (edt(~a) - edt(a)).astype(np.float32) / 2
    with open(f'out/m_{n}.sdf', 'wb') as f: np.array([s.shape[1], s.shape[0]], np.int32).tofile(f); s.tofile(f)
