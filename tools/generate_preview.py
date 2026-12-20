"""Generate the social preview image. Requires Pillow and a local TrueType font."""
from pathlib import Path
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


image = Image.new("RGB", (1200, 630), "#101019")
draw = ImageDraw.Draw(image)
for x in range(760, 1200, 32):
    for y in range(32, 630, 32):
        draw.ellipse((x, y, x + 3, y + 3), fill="#38304e")
draw.rounded_rectangle((64, 56, 112, 104), 14, fill="#b89fff")
draw.text((78, 57), "S", font=font(32, True), fill="#171025")
draw.text((128, 62), "Сэм / TG DEV", font=font(27, True), fill="#f5f3ff")
draw.text((64, 175), "Telegram-боты", font=font(65, True), fill="#f5f3ff")
draw.text((64, 254), "и автоматизация", font=font(65, True), fill="#b59aff")
draw.text((67, 375), "Python-разработка для бизнеса", font=font(30), fill="#b3b0c6")
draw.rounded_rectangle((64, 482, 346, 548), 16, fill="#b89fff")
draw.text((87, 492), "Смотреть работы", font=font(25, True), fill="#171025")
draw.rounded_rectangle((790, 147, 1136, 478), 22, fill="#252139", outline="#514468", width=2)
for i, label in enumerate(("Заказ", "Проверка", "Результат")):
    y = 174 + i * 95
    draw.rounded_rectangle((814, y, 1112, y + 72), 13, fill="#33294d", outline="#715c9c", width=2)
    draw.text((833, y + 16), f"0{i + 1}  {label}", font=font(23, True), fill="#e1d5ff")
image.save(ROOT / "preview.png", optimize=True)
