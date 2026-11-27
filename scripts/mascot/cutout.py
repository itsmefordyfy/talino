"""White background -> transparent, one shared crop per character (needs pillow, numpy, scipy).
usage: python3 cutout.py <in-dir> <out-dir>   then save each out PNG as lossless WebP into assets/images/<tali|tala>/ (PIL: lossless=True, method=6).
The flat 255 white of the generated background is told apart from the real whites (eyes, mug, drawstrings are slightly off 255).
"""
import sys, glob, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, dst = sys.argv[1:3]
os.makedirs(dst, exist_ok=True)
EIGHT = np.ones((3,3), bool)

def cut(path):
    rgb = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    mn, mx = rgb.min(2), rgb.max(2)
    bright = (mn >= 238) & ((mx - mn) <= 14)
    lab, n = ndi.label(bright, EIGHT)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
    bg = np.isin(lab, list(border))
    # white gaps enclosed by the art (between an arm and the body, inside a loop) are background too;
    # the mug and laptop highlights are not pure enough white / too small, so they stay.
    for i in range(1, n+1):
        if i in border: continue
        m = lab == i
        a = m.sum()
        fl = (rgb[m].min(1) >= 254.5).mean()
        if (a >= 120 and fl > 0.9) or (a >= 4000 and fl > 0.6): bg |= m
    band = ndi.binary_dilation(bg, EIGHT, iterations=2) & ~bg
    solid = ~ndi.binary_dilation(bg, EIGHT, iterations=3)
    idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    nearest = rgb[idx[0], idx[1]]
    alpha = np.ones(bg.shape, np.float32)
    alpha[bg] = 0
    c = nearest[band]
    p = rgb[band]
    den = np.maximum(255 - c, 1)
    w = (255 - c) > 40
    a = np.where(w, (255 - p) / den, 0).sum(1) / np.maximum(w.sum(1), 1)
    a = np.clip(a, 0, 1)
    a[w.sum(1) == 0] = 1
    alpha[band] = a
    out = rgb.copy()
    out[band] = c
    return np.dstack([out, alpha * 255]).astype(np.uint8)

files = sorted(glob.glob(f'{src}/*.png'))
arrs = {os.path.basename(f)[:-4]: cut(f) for f in files}
ys = xs = None
x0=y0=10**9; x1=y1=0
for a in arrs.values():
    ys_, xs_ = np.where(a[...,3] > 8)
    x0, x1, y0, y1 = min(x0, xs_.min()), max(x1, xs_.max()), min(y0, ys_.min()), max(y1, ys_.max())
pad = 24
cx, cy = (x0+x1)//2, (y0+y1)//2
half = max(x1-x0, y1-y0)//2 + pad
H, W = next(iter(arrs.values())).shape[:2]
box = (cx-half, cy-half, cx+half, cy+half)
print('union bbox', x0,y0,x1,y1, 'crop', box)
for k, a in arrs.items():
    im = Image.fromarray(a, 'RGBA')
    big = Image.new('RGBA', (W+2*half, H+2*half), (0,0,0,0)); big.paste(im, (half, half))
    im = big.crop((box[0]+half, box[1]+half, box[2]+half, box[3]+half)).resize((1024,1024), Image.LANCZOS)
    im.save(f'{dst}/{k}.png')
