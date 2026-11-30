"""Cut scripts/ghost-sheet.jpg into public/ghosts/ghost-NN.png (transparent).

Needs: pillow, numpy, scipy.   Run: python3 scripts/slice-ghosts.py
Order is row by row, left to right.
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'ghost-sheet.jpg')
OUT = os.path.join(HERE, '..', 'public', 'ghosts')
TARGET_H = 300          # sprite height in px
TINT = (222, 232, 252)  # pale moonlit blue for the white body

os.makedirs(OUT, exist_ok=True)
im = Image.open(SRC).convert('RGB')
rgb = np.asarray(im).astype(np.float32)
gray = rgb.mean(axis=2)

# 1. find each ghost: dark pixels, grown so claws and tatters join the body
ink = gray < 200
grown = ndi.binary_dilation(ink, iterations=2)
labels, n = ndi.label(grown)
boxes = []
for i, sl in enumerate(ndi.find_objects(labels), start=1):
    h = sl[0].stop - sl[0].start
    w = sl[1].stop - sl[1].start
    if h * w < 4000:
        continue
    boxes.append((sl[0].start, sl[0].stop, sl[1].start, sl[1].stop, i))

# 2. order: rows by vertical centre, then left to right
boxes.sort(key=lambda b: (b[0] + b[1]) / 2)
rows, cur = [], [boxes[0]]
for b in boxes[1:]:
    if abs((b[0] + b[1]) / 2 - (cur[-1][0] + cur[-1][1]) / 2) < 60:
        cur.append(b)
    else:
        rows.append(cur)
        cur = [b]
rows.append(cur)
ordered = [b for r in rows for b in sorted(r, key=lambda b: b[2])]
print('ghosts found:', len(ordered), 'rows:', [len(r) for r in rows])

# 3. cut out, make the background transparent, tint, save
for idx, (y0, y1, x0, x1, lab_id) in enumerate(ordered):
    pad = 4
    y0, x0 = max(y0 - pad, 0), max(x0 - pad, 0)
    y1, x1 = min(y1 + pad, im.height), min(x1 + pad, im.width)
    crop = rgb[y0:y1, x0:x1]
    g = crop.mean(axis=2)
    white = g >= 238
    lab, _ = ndi.label(white)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # drop loose specks (pieces of neighbouring ghosts): keep big shapes only
    shapes, count = ndi.label(alpha > 0)
    if count > 1:
        sizes = ndi.sum(np.ones_like(shapes), shapes, index=range(1, count + 1))
        keep = [k + 1 for k, sz in enumerate(sizes) if sz >= 0.08 * max(sizes)]
        alpha = np.where(np.isin(shapes, keep), alpha, 0).astype(np.uint8)
    # tint the near-white body, keep the ink lines
    t = np.clip((g - 120) / 120, 0, 1)[..., None]
    tinted = crop * (1 - t) + np.array(TINT, dtype=np.float32) * t
    tinted = np.where((g > 150)[..., None], tinted, crop * 0.55)
    out = np.dstack([tinted, alpha]).astype(np.uint8)
    sprite = Image.fromarray(out, 'RGBA')
    a = sprite.getchannel('A').filter(ImageFilter.GaussianBlur(0.7))
    sprite.putalpha(a)
    ratio = TARGET_H / sprite.height
    sprite = sprite.resize((max(1, round(sprite.width * ratio)), TARGET_H), Image.LANCZOS)
    sprite = sprite.quantize(colors=96, method=Image.Quantize.FASTOCTREE)
    sprite.save(os.path.join(OUT, f'ghost-{idx:02d}.png'), optimize=True)
print('saved to', os.path.abspath(OUT))
