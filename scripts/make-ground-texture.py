"""Make public/ground-texture.jpg from scripts/ground-photo.jpg.

Takes the bare soil and moss at the bottom of the photo, tints it moonlight
blue, and blends its edges so it repeats sideways with no seam.

Needs: pillow, numpy.   Run: python3 scripts/make-ground-texture.py
"""
import os
import numpy as np
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'ground-photo.jpg')
OUT = os.path.join(HERE, '..', 'public', 'ground-texture.jpg')

photo = Image.open(SRC).convert('L')
w, h = photo.size
crop = photo.crop((0, 700, w, h))          # bare ground only, no stones
crop = ImageOps.autocontrast(crop, cutoff=1)

# grey -> night-blue colour ramp (dark soil to pale moonlit moss)
ramp = ImageOps.colorize(
    crop,
    black=(4, 8, 16),
    mid=(30, 44, 64),
    white=(112, 130, 160),
    blackpoint=0,
    midpoint=95,
    whitepoint=235,
)

# Make it repeat sideways with no seam. B is the picture shifted by half a
# width: its edges are continuous (they were the middle of the picture), but
# its middle is not. So use B near the edges and the original A in the middle.
a = np.asarray(ramp).astype(np.float32)
b = np.roll(a, a.shape[1] // 2, axis=1)
x = np.linspace(-1, 1, a.shape[1])
mask = np.exp(-(x / 0.42) ** 2 * 1.6)[None, :, None]   # 1 in the middle, ~0 at the edges
tile = Image.fromarray((a * mask + b * (1 - mask)).clip(0, 255).astype(np.uint8))
tile.save(OUT, quality=84, optimize=True)
print('wrote', os.path.abspath(OUT), tile.size)
