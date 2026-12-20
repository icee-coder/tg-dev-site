"""Build a readable attribution page from the image manifest."""
import json
from pathlib import Path
from html import escape

root = Path(__file__).parent
raw = json.loads((root / "image-credits.json").read_text(encoding="utf-8-sig"))
def flatten(items):
    for item in items:
        if "value" in item:
            yield from flatten(item["value"])
        elif "file" in item:
            yield item

entries = list(flatten(raw))
(root / "image-credits.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
rows = []
for item in entries:
    license_name = escape(item["license"])
    if item["license"] == "CC BY 2.0":
        license_name = '<a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>'
    rows.append(f'<article><img src="{escape(item["file"], quote=True)}" alt=""><div><h2>{escape(item["title"])}</h2><p>{escape(item["author"])} · {license_name}</p><a href="{escape(item["source"], quote=True)}">Источник изображения ↗</a></div></article>')
page = """<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Источники изображений</title><link rel="stylesheet" href="base.css"><style>
body{background:#f3efe4;color:#263029;font:17px/1.5 Arial,sans-serif;padding:5%}h1{font:clamp(38px,6vw,80px) Georgia,serif;letter-spacing:-.06em}article{display:flex;align-items:center;gap:22px;border-top:1px solid #aeb3a7;padding:18px 0}article img{width:120px;height:85px;object-fit:contain}article h2{font-size:20px}a{text-decoration:underline}main{max-width:950px}p{margin:8px 0}
</style></head><body><main><a href="./">← Все проекты</a><h1>Источники изображений</h1><p>Фотографии Treehotel использованы с указанием авторов по лицензии CC BY 2.0. Репродукции произведений находятся в общественном достоянии. Фото продукции предоставлены сайтом TIMEMORE как справочные материалы концепта. Для коммерческого использования материалов бренда проверьте разрешение правообладателя.</p>""" + "".join(rows) + "</main></body></html>"
(root / "credits.html").write_text(page, encoding="utf-8")
