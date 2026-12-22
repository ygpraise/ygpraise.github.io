"""로컬 미리보기용: 사진을 줄여 private/intro/(git 제외)에 저장한다.
사용법: python3 scripts/prepare_local_intro.py <사진 파일...>"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

out = Path(__file__).resolve().parent.parent / "private/intro"
out.mkdir(parents=True, exist_ok=True)
for i, source in enumerate(sys.argv[1:], 1):
    img = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    img.thumbnail((1200, 1200), Image.LANCZOS)
    img.save(out / f"{i:02}.jpg", quality=85)  # EXIF는 저장하지 않는다
print(f"{len(sys.argv) - 1}장 -> {out}")
