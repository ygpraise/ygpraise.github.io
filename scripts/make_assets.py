"""교회 로고(단색·투명 배경)와 PWA 아이콘을 만든다.
사용법: python3 scripts/make_assets.py <빨간 로고 원본 이미지>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BLUE, YELLOW, INK = (47, 111, 176), (255, 214, 107), (31, 42, 55)


def logo(source):
    rgb = Image.open(source).convert("RGB")
    # 붉은 정도를 투명도로 사용한다. 흰 배경과 아래의 파란 표시는 0이 된다.
    alpha = Image.new("L", rgb.size)
    alpha.putdata([min(255, max(0, (r - max(g, b) - 30) * 2)) for r, g, b in rgb.get_flattened_data()])
    out = Image.new("RGBA", rgb.size, BLUE + (0,))
    out.putalpha(alpha)
    out = out.crop(alpha.getbbox())
    out.thumbnail((320, 320), Image.LANCZOS)
    out.save(ROOT / "src/assets/church-logo.png", optimize=True)


def icon(size):
    s = size * 4
    img = Image.new("RGB", (s, s), BLUE)
    d = ImageDraw.Draw(img)
    p = lambda v: int(v * s / 100)
    d.ellipse([p(18), p(18), p(82), p(82)], fill=YELLOW)
    w = p(3.4)
    d.line([(p(43), p(62)), (p(43), p(38)), (p(63), p(34)), (p(63), p(58))], fill=INK, width=w, joint="curve")
    for x, y in ((37, 62), (57, 58)):
        d.ellipse([p(x - 7), p(y - 6), p(x + 7) - w // 2, p(y + 6)], outline=INK, width=w)
    img.resize((size, size), Image.LANCZOS).save(ROOT / f"public/icons/icon-{size}.png", optimize=True)


if len(sys.argv) > 1:
    logo(sys.argv[1])
for n in (180, 192, 512):
    icon(n)
