"""Build the fixed-body mascot and its small animation atlases.

Requires Pillow and NumPy. Run from any directory with Python.
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets"
SIZE = (1000, 899)
SOURCE_SIZE = (1323, 1189)


def box(coords):
    return tuple(round(v * SIZE[i % 2] / SOURCE_SIZE[i % 2])
                 for i, v in enumerate(coords))


def save_webp(image, name):
    image.save(OUT / name, "WEBP", lossless=True, quality=100, method=6, exact=True)


def make_eyes(base):
    bounds = box((390, 440, 785, 605))
    bx, by, br, bb = bounds
    original = np.asarray(base).copy()
    clean = original.copy()
    eyes = []
    for coords in [(410, 460, 545, 590), (630, 460, 765, 590)]:
        x, y, r, b = box(coords)
        crop = original[y:b, x:r].copy()
        brightness = crop[:, :, :3].max(axis=2).astype(float)
        crop[:, :, 3] = (np.clip((brightness-52)/65, 0, 1)*255).astype("uint8")
        eyes.append((x, y, Image.fromarray(crop)))
        t = np.linspace(0, 1, r-x)[None, :, None]
        clean[y:b, x:r, :3] = (
            original[y:b, x:x+1, :3]*(1-t) + original[y:b, r-1:r, :3]*t
        ).astype("uint8")
    # Include a little extra screen around each eye for the moving glow.
    w, h = br-bx, bb-by
    atlas = Image.new("RGBA", (w*3, h*5))
    for blink in range(5):
        for gaze in range(3):
            if blink == 0 and gaze == 0:
                frame = base.crop(bounds)
            else:
                frame = Image.fromarray(clean).crop(bounds)
                for index, (x, y, sprite) in enumerate(eyes):
                    height = max(3, round(sprite.height * (1, .78, .48, .22, .07)[blink]))
                    eye = sprite.resize((sprite.width, height), Image.Resampling.LANCZOS)
                    inward = (1 if index == 0 else -1) * gaze * 2
                    pos = (x-bx+inward, y-by+(sprite.height-height)//2+gaze)
                    frame.alpha_composite(eye, pos)
            atlas.paste(frame, (gaze*w, blink*h))
    save_webp(atlas, "mascot-eyes.webp")
    print("eyes", bounds, (w, h))


def make_hand(base):
    bounds = box((400, 650, 600, 830))
    x0, y0, x1, y1 = bounds
    raw = np.asarray(base)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(float)
    sx_scale, sy_scale = SIZE[0]/1323, SIZE[1]/1189
    weight = np.exp(-(((xx-515*sx_scale)/(90*sx_scale))**2
                      + ((yy-720*sy_scale)/(75*sy_scale))**2))
    edge = np.minimum.reduce([xx-x0, x1-1-xx, yy-y0, y1-1-yy])
    weight *= np.clip(edge/12, 0, 1)
    w, h = x1-x0, y1-y0
    atlas = Image.new("RGBA", (w*8, h*6))
    for frame in range(48):
        phase = frame/48
        # Short presses with a pause between groups of keystrokes.
        tap = max(math.exp(-((phase-p)/.063)**2) for p in (.16, .39, .68, .83))
        tap *= min(1, phase*20, (1-phase)*20)
        angle = .22*tap*weight
        dx, dy = xx-430*sx_scale, yy-745*sy_scale
        sx = xx + (np.cos(angle)-1)*dx + np.sin(angle)*dy - 10*sx_scale*tap*weight
        sy = yy - np.sin(angle)*dx + (np.cos(angle)-1)*dy
        sx = np.clip(sx, 0, SIZE[0]-2)
        sy = np.clip(sy, 0, SIZE[1]-2)
        ix, iy = sx.astype(int), sy.astype(int)
        fx, fy = (sx-ix)[:, :, None], (sy-iy)[:, :, None]
        patch = (raw[iy, ix]*(1-fx)*(1-fy) + raw[iy, ix+1]*fx*(1-fy)
                 + raw[iy+1, ix]*(1-fx)*fy + raw[iy+1, ix+1]*fx*fy)
        atlas.paste(Image.fromarray(patch.astype("uint8")), ((frame%8)*w, (frame//8)*h))
    save_webp(atlas, "mascot-hand.webp")
    print("hand", bounds, (w, h))


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    base = Image.open(ROOT / "tools/mascot-source.png").convert("RGBA")
    if base.size != SOURCE_SIZE:
        raise ValueError(f"Unexpected source size: {base.size}")
    base = base.resize(SIZE, Image.Resampling.LANCZOS)
    save_webp(base, "mascot.webp")
    make_eyes(base)
    make_hand(base)
