"""Make the ground from the bottom of the cemetery silhouette picture.

  public/ground-ink.png   speckled ink grain (repeats in both directions)

It is cut from public/cemetery-silhouette-wide.png, so the ground matches
the background exactly.   Needs: pillow, numpy.
Run: python3 scripts/make-ink-ground.py
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
SRC = os.path.join(PUB, 'cemetery-silhouette-wide.png')
INK = (5, 5, 16)

src = np.asarray(Image.open(SRC).convert('RGBA')).astype(np.float32)
alpha = src[..., 3] / 255.0
W = 800  # one copy of the picture (the wide file is it plus its mirror)


def seamless_x(a):
    """Blend the left and right edges so the strip repeats sideways."""
    b = np.roll(a, a.shape[1] // 2, axis=1)
    x = np.linspace(-1, 1, a.shape[1])
    m = np.exp(-(x / 0.42) ** 2 * 1.6)[None, :]
    return a * m + b * (1 - m)


def seamless_y(a):
    """Blend the top and bottom edges so the strip repeats downward."""
    b = np.roll(a, a.shape[0] // 2, axis=0)
    y = np.linspace(-1, 1, a.shape[0])
    m = np.exp(-(y / 0.42) ** 2 * 1.6)[:, None]
    return a * m + b * (1 - m)


def save_ink(a, out):
    img = np.zeros(a.shape + (4,), np.uint8)
    img[..., 0], img[..., 1], img[..., 2] = INK
    img[..., 3] = (a.clip(0, 1) * 255).astype(np.uint8)
    Image.fromarray(img, 'RGBA').save(out, optimize=True)


# 1. ink grain: the solid bottom band (rows 650-710) with its speckle holes
band = alpha[650:710, :W]
grain = seamless_y(seamless_x(band))
save_ink(grain, os.path.join(PUB, 'ground-ink.png'))
print('wrote ground-ink.png', grain.shape)
