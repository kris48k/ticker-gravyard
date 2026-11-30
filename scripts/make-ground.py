"""Draw the two repeating ground tiles used by the cemetery.

  public/ground-tufts.png   grass tufts, pebbles, dry leaves, dirt patches
  public/ground-fringe.png  tall dark grass along the bottom edge

Needs: pillow.   Run: python3 scripts/make-ground.py
Both tiles wrap around, so they repeat sideways with no seam.
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public')
SS = 2  # draw at 2x, then shrink for smooth edges


def wrapped(draw_fn, x, w, margin):
    """Call draw_fn at x, and again shifted by +-w when near an edge."""
    draw_fn(x)
    if x < margin:
        draw_fn(x + w)
    if x > w - margin:
        draw_fn(x - w)


def tufts_tile(w=1400, h=360, seed=7):
    rnd = random.Random(seed)
    img = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))

    # soft dirt patches, drawn on their own layer so they can be blurred
    dirt = Image.new('RGBA', img.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(dirt)
    for _ in range(18):
        x, y = rnd.uniform(0, w), rnd.uniform(h * 0.2, h)
        s = 0.5 + y / h
        rw, rh = rnd.uniform(50, 120) * s, rnd.uniform(10, 24) * s

        def patch(px, y=y, rw=rw, rh=rh):
            dd.ellipse([(px - rw) * SS, (y - rh) * SS, (px + rw) * SS, (y + rh) * SS], fill=(34, 28, 30, 120))

        wrapped(patch, x, w, rw)
    dirt = dirt.filter(ImageFilter.GaussianBlur(10 * SS))
    img.alpha_composite(dirt)

    d = ImageDraw.Draw(img)
    items = []
    for _ in range(70):
        items.append(('pebble', rnd.uniform(0, w), rnd.uniform(h * 0.12, h * 0.98)))
    for _ in range(46):
        items.append(('leaf', rnd.uniform(0, w), rnd.uniform(h * 0.12, h * 0.98)))
    for _ in range(230):
        items.append(('tuft', rnd.uniform(0, w), rnd.uniform(h * 0.06, h * 0.98)))
    items.sort(key=lambda it: it[2])  # far (top) first, near (bottom) last

    for kind, x, y in items:
        s = 0.3 + 1.0 * (y / h)  # things near the bottom are bigger

        if kind == 'pebble':
            pw, ph = rnd.uniform(5, 14) * s, rnd.uniform(3, 8) * s

            def pebble(px, y=y, pw=pw, ph=ph):
                d.ellipse([(px - pw) * SS, (y - ph) * SS, (px + pw) * SS, (y + ph) * SS], fill=(52, 64, 86, 235))
                d.ellipse([(px - pw * 0.7) * SS, (y - ph * 0.9) * SS, (px + pw * 0.2) * SS, (y - ph * 0.1) * SS], fill=(98, 114, 142, 200))

            wrapped(pebble, x, w, pw)

        elif kind == 'leaf':
            lw, lh = rnd.uniform(5, 10) * s, rnd.uniform(2, 4) * s
            ang = rnd.uniform(0, math.pi)
            col = rnd.choice([(112, 74, 46, 220), (92, 62, 44, 220), (128, 88, 52, 200)])

            def leaf(px, y=y, lw=lw, lh=lh, ang=ang, col=col):
                pts = []
                for t in range(0, 360, 30):
                    a = math.radians(t)
                    ex, ey = math.cos(a) * lw, math.sin(a) * lh
                    pts.append(((px + ex * math.cos(ang) - ey * math.sin(ang)) * SS, (y + ex * math.sin(ang) + ey * math.cos(ang)) * SS))
                d.polygon(pts, fill=col)

            wrapped(leaf, x, w, lw)

        else:  # grass tuft: a fan of curved blades
            blades = rnd.randint(5, 9)
            tuft_h = rnd.uniform(9, 22) * s
            tuft_w = rnd.uniform(1.4, 2.2) * s
            seeds = [(rnd.uniform(-1, 1), rnd.uniform(0.55, 1.0), rnd.random() < 0.28) for _ in range(blades)]

            def tuft(px, y=y, tuft_h=tuft_h, tuft_w=tuft_w, seeds=seeds):
                for lean, hh, light in seeds:
                    base_x = px + lean * 3 * (tuft_h / 14)
                    tip_x = px + lean * tuft_h * 0.7
                    tip_y = y - tuft_h * hh
                    mid_x = (base_x + tip_x) / 2 + lean * 2
                    col = (52, 88, 98, 235) if light else (22, 42, 46, 245)
                    d.polygon(
                        [
                            ((base_x - tuft_w) * SS, y * SS),
                            ((mid_x - tuft_w * 0.5) * SS, ((y + tip_y) / 2) * SS),
                            (tip_x * SS, tip_y * SS),
                            ((mid_x + tuft_w * 0.5) * SS, ((y + tip_y) / 2) * SS),
                            ((base_x + tuft_w) * SS, y * SS),
                        ],
                        fill=col,
                    )

            wrapped(tuft, x, w, tuft_h)

    return img.resize((w, h), Image.LANCZOS)


def fringe_tile(w=1400, h=150, seed=11):
    rnd = random.Random(seed)
    img = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    blades = []
    for _ in range(300):
        blades.append((rnd.uniform(0, w), rnd.uniform(26, h * 0.95), rnd.uniform(-14, 14), rnd.uniform(2.2, 4.2)))
    blades.sort(key=lambda b: b[1])  # tall, far blades first
    for x, bh, lean, bw in blades:
        col = rnd.choice([(5, 10, 18, 255), (8, 15, 24, 255), (12, 22, 30, 255)])

        def blade(px, bh=bh, lean=lean, bw=bw, col=col):
            base_y = h + 4
            tip_x, tip_y = px + lean, base_y - bh
            mid_x = px + lean * 0.35
            d.polygon(
                [
                    ((px - bw) * SS, base_y * SS),
                    ((mid_x - bw * 0.55) * SS, ((base_y + tip_y) / 2) * SS),
                    (tip_x * SS, tip_y * SS),
                    ((mid_x + bw * 0.55) * SS, ((base_y + tip_y) / 2) * SS),
                    ((px + bw) * SS, base_y * SS),
                ],
                fill=col,
            )

        wrapped(blade, x, w, abs(lean) + 6)
    # solid base so the bottom edge has no gaps
    d.rectangle([0, (h - 10) * SS, w * SS, h * SS], fill=(5, 10, 18, 255))
    return img.resize((w, h), Image.LANCZOS)


if __name__ == '__main__':
    tufts_tile().save(os.path.join(OUT, 'ground-tufts.png'), optimize=True)
    fringe_tile().save(os.path.join(OUT, 'ground-fringe.png'), optimize=True)
    print('wrote ground-tufts.png and ground-fringe.png')
