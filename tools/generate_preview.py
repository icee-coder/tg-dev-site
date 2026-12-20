"""Generate the social preview image. Requires Pillow and a local TrueType font."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path("C:/Windows/Fonts")


def font(size, bold=False):
    candidates = [
        FONT_DIR / ("segoeuib.ttf" if bold else "segoeui.ttf"),
        Path("/usr/share/fonts/truetype/dejavu") / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    raise RuntimeError("Install Segoe UI or DejaVu Sans to generate the preview")


image = Image.new("RGB", (1200, 630), "#0c0c16")
draw = ImageDraw.Draw(image)
for x in range(650, 1200, 35):
    draw.line((x, 0, x, 630), fill="#1c172a")
for y in range(0, 630, 35):
    draw.line((650, y, 1200, y), fill="#1c172a")
draw.text((64, 52), "Семён / IT-решения", font=font(27, True), fill="#b7a1ff")
draw.text((60, 178), "IT-решения", font=font(76, True), fill="#f3f1ff")
draw.text((60, 264), "для бизнеса", font=font(76, True), fill="#f3f1ff")
draw.text((65, 388), "Разработка, автоматизация и AI", font=font(27), fill="#aaa9bf")
draw.rounded_rectangle((64, 484, 339, 550), 12, fill="#b7a1ff")
draw.text((87, 497), "Обсудить задачу", font=font(24, True), fill="#160e2a")


def center(t):
    r = 2.02 + .67 * math.cos(3*t)
    return (r*math.cos(2*t), r*math.sin(2*t), .67*math.sin(3*t))


def project(t, u):
    c, a, b = center(t), center(t-.001), center(t+.001)
    v = [b[i]-a[i] for i in range(3)]
    n = [-v[1], v[0], 0]
    length = math.sqrt(sum(x*x for x in n)) or 1
    n = [x/length for x in n]
    length = math.sqrt(sum(x*x for x in v)) or 1
    v = [x/length for x in v]
    q = [v[1]*n[2]-v[2]*n[1], v[2]*n[0]-v[0]*n[2], v[0]*n[1]-v[1]*n[0]]
    x, y, z = [c[i]+.32*(math.cos(u)*n[i]+math.sin(u)*q[i]) for i in range(3)]
    y, z = y*math.cos(.68)-z*math.sin(.68), y*math.sin(.68)+z*math.cos(.68)
    x, z = x*math.cos(-.36)+z*math.sin(-.36), -x*math.sin(-.36)+z*math.cos(-.36)
    x, y = x*math.cos(-.54)-y*math.sin(-.54), x*math.sin(-.54)+y*math.cos(-.54)
    s = 70*8/(8-z)
    return (930+x*s, 310+y*s), z


edges = []
for i in range(160):
    for j in range(12):
        t, u = math.tau*i/160, math.tau*j/12
        p, z = project(t, u)
        for t2, u2 in [(t+math.tau/160, u), (t, u+math.tau/12)]:
            q, z2 = project(t2, u2)
            edges.append(((z+z2)/2, p, q))
for depth, p, q in sorted(edges, key=lambda e: e[0]):
    k = max(0, min(1, (depth+3)/6))
    draw.line((p, q), fill=(int(91+95*k), int(65+104*k), int(155+100*k)), width=1)
image.save(ROOT / "preview.png", optimize=True)
