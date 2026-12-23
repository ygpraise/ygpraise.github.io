"""교회 로고(단색·투명 배경)를 만든다. PWA 아이콘은 scripts/make_icons.mjs.
사용법: python3 scripts/make_assets.py <빨간 로고 원본 이미지>"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BLUE = (47, 111, 176)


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


logo(sys.argv[1])
