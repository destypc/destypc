"""
Prepara as imagens que o build.mjs embute nos SVGs:

  scripts/images/src/   originais (prints dos sites)
  scripts/images/       versões prontas, no tamanho de uso

  screen-*.webp         prints dos sites em 16:9, 1200px de largura
  avatar-<login>.webp   foto do GitHub (baixada na hora)
  logo-*.png            símbolos dos projetos (já prontos, vindos da LZdev)

Rodar quando trocar um print ou a foto do GitHub:
    pip install pillow
    python scripts/images.py        (ou: npm run images)
"""
import io
import re
import urllib.request
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
SRC = HERE / "images" / "src"
OUT = HERE / "images"


def screen(src):
    """Print em 16:9 (a janela do cartão). Mais alto que isso, corta embaixo;
    mais largo, ganha altura na cor do fundo da página."""
    name = src.stem.removeprefix("screen-")
    im = Image.open(src).convert("RGB")
    target_h = round(im.width * 9 / 16)
    if im.height < target_h:
        fill = im.getpixel((8, im.height - 8))
        canvas = Image.new("RGB", (im.width, target_h), fill)
        canvas.paste(im, (0, 0))
        im = canvas
    im = im.crop((0, 0, im.width, target_h))
    im.resize((1200, 675), Image.LANCZOS).save(OUT / f"screen-{name}.webp", "WEBP", quality=80, method=6)


def avatar(login, size=320):
    req = urllib.request.Request(f"https://github.com/{login}.png?size={size}", headers={"User-Agent": "readme-build"})
    with urllib.request.urlopen(req, timeout=20) as r:
        im = Image.open(io.BytesIO(r.read())).convert("RGB")
    im.resize((size, size), Image.LANCZOS).save(OUT / f"avatar-{login}.webp", "WEBP", quality=84, method=6)


if __name__ == "__main__":
    for f in sorted(SRC.glob("screen-*.png")):
        screen(f)

    content = (HERE / "content.mjs").read_text(encoding="utf-8")
    login = re.search(r"login:\s*'([^']+)'", content).group(1)
    try:
        avatar(login)
    except Exception as e:  # sem rede: mantém a foto que já existe
        print(f"aviso: não baixei a foto de {login} ({e})")

    for f in sorted(OUT.glob("*.*")):
        print(f"{f.name:32} {f.stat().st_size / 1024:6.0f} kB")
