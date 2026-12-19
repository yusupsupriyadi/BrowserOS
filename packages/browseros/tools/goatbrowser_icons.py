#!/usr/bin/env python3
"""Render GoatBrowser's browser icons from the shared mark paths.

The goat mark lives once, in
packages/browseros-agent/packages/shared/src/constants/goat-mark.ts, traced
from the "Ikon maskot" artwork in design/goatbrowser/goatbrowser-ui.figcraft.
Its 64 unit square is the app tile itself: a purple gradient (bottom #4A35B8,
top #8466FA) with rounded corners, the head in black and the eye in white.
Below 32 px the simple drawing is used. This script writes every file bos_build
copies for the goatbrowser product into resources/goatbrowser/icons/, and the
extension's icons into claw-app's public/icon/. Run it again after the mark
changes:

    uv run python tools/goatbrowser_icons.py
"""

import re
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

PACKAGE_ROOT = Path(__file__).resolve().parents[1]
MARK_SOURCE = (
    PACKAGE_ROOT.parent
    / "browseros-agent/packages/shared/src/constants/goat-mark.ts"
)
OUT = PACKAGE_ROOT / "resources/goatbrowser/icons"
# The GoatBrowser extension (claw-app) ships its own toolbar and page icons.
EXTENSION_ICONS = PACKAGE_ROOT.parent / "browseros-agent/apps/claw-app/public/icon"

VIEWBOX = 64.0
WHITE = (255, 255, 255, 255)
BLACK = (0, 0, 0, 255)
# Steps per cubic segment when flattening curves; 24 keeps the 1024 px icon
# smooth at the supersampled size.
CURVE_STEPS = 24

Polygon = list[tuple[float, float]]


def _parse_path(d: str) -> list[Polygon]:
    """Flatten an absolute M/L/C/Z path (potrace output) into polygons."""
    tokens = re.findall(r"[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?", d)
    polygons: list[Polygon] = []
    current: Polygon = []
    i = 0
    command = ""
    while i < len(tokens):
        if tokens[i] in "MLCZ":
            command = tokens[i]
            i += 1
            if command == "Z":
                if current:
                    polygons.append(current)
                current = []
            continue
        if command == "M":
            if current:
                polygons.append(current)
            current = [(float(tokens[i]), float(tokens[i + 1]))]
            i += 2
            command = "L"  # Extra pairs after M are line-tos.
        elif command == "L":
            current.append((float(tokens[i]), float(tokens[i + 1])))
            i += 2
        elif command == "C":
            x0, y0 = current[-1]
            x1, y1, x2, y2, x3, y3 = (float(t) for t in tokens[i : i + 6])
            for step in range(1, CURVE_STEPS + 1):
                t = step / CURVE_STEPS
                u = 1 - t
                current.append(
                    (
                        u**3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3,
                        u**3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3,
                    )
                )
            i += 6
        else:
            raise SystemExit(f"unsupported path data near token {tokens[i]!r}")
    if current:
        polygons.append(current)
    return polygons


def _read_mark() -> dict[str, str]:
    text = MARK_SOURCE.read_text(encoding="utf-8")

    def string(name: str) -> str:
        match = re.search(rf"{name}\s*=\s*'([^']+)'", text)
        if not match:
            raise SystemExit(f"{name} not found in {MARK_SOURCE}")
        return match.group(1)

    radius = re.search(r"GOAT_TILE_RADIUS\s*=\s*([\d.]+)", text)
    gradient = re.search(
        r"GOAT_TILE_GRADIENT\s*=\s*\{\s*bottom:\s*'(#[0-9a-fA-F]{6})',\s*top:\s*'(#[0-9a-fA-F]{6})'",
        text,
    )
    if not radius or not gradient:
        raise SystemExit(f"tile constants not found in {MARK_SOURCE}")
    return {
        "full": string("GOAT_MARK_FULL_PATH"),
        "full_eye": string("GOAT_MARK_FULL_EYE"),
        "simple": string("GOAT_MARK_SIMPLE_PATH"),
        "simple_eye": string("GOAT_MARK_SIMPLE_EYE"),
        "radius": radius.group(1),
        "bottom": gradient.group(1),
        "top": gradient.group(2),
    }


MARK = _read_mark()
DRAWINGS = {
    "full": (_parse_path(MARK["full"]), _parse_path(MARK["full_eye"])),
    "simple": (_parse_path(MARK["simple"]), _parse_path(MARK["simple_eye"])),
}
RADIUS = float(MARK["radius"])


def _hex(color: str) -> tuple[int, int, int]:
    return tuple(int(color[i : i + 2], 16) for i in (1, 3, 5))  # type: ignore[return-value]


def _mask(polygons: list[Polygon], big: int) -> Image.Image:
    """Even-odd fill: each subpath toggles coverage, so the eye is a hole."""
    scale = big / VIEWBOX
    mask = Image.new("1", (big, big), 0)
    for polygon in polygons:
        layer = Image.new("1", (big, big), 0)
        ImageDraw.Draw(layer).polygon(
            [(x * scale, y * scale) for x, y in polygon], fill=1
        )
        mask = ImageChops.logical_xor(mask, layer)
    return mask.convert("L")


def _supersample(size: int) -> int:
    # Large icons are already smooth; keep the working canvas under 4096 px.
    return max(2, min(8, 4096 // size))


def render(size: int, *, mono: bool = False) -> Image.Image:
    """One icon at `size` px.

    The default is the app tile: gradient, black head, white eye. `mono` is
    Chromium's single-colour variant: a white tile with the head cut out.
    """
    big = size * _supersample(size)
    body, eye = DRAWINGS["simple" if size < 32 else "full"]
    tile = Image.new("L", (big, big), 0)
    ImageDraw.Draw(tile).rounded_rectangle(
        (0, 0, big - 1, big - 1), radius=round(big * RADIUS / VIEWBOX), fill=255
    )
    head = ImageChops.multiply(_mask(body, big), tile)
    if mono:
        image = Image.new("RGBA", (big, big), WHITE)
        image.putalpha(ImageChops.subtract(tile, head))
        return image.resize((size, size), Image.LANCZOS)

    bottom, top = _hex(MARK["bottom"]), _hex(MARK["top"])
    column = Image.new("RGB", (1, big))
    for y in range(big):
        t = y / (big - 1)  # 0 at the top edge, 1 at the bottom
        column.putpixel(
            (0, y), tuple(round(top[c] + (bottom[c] - top[c]) * t) for c in range(3))
        )
    image = column.resize((big, big)).convert("RGBA")
    image.paste(BLACK, (0, 0), head)
    image.paste(WHITE, (0, 0), ImageChops.multiply(_mask(eye, big), tile))
    image.putalpha(tile)
    return image.resize((size, size), Image.LANCZOS)


def save(relative: str, image: Image.Image) -> None:
    path = OUT / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path)


def save_ico(relative: str, sizes: list[int]) -> None:
    path = OUT / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    frames = [render(size) for size in sizes]
    # Each frame is drawn at its own size, so small frames get the simple mark.
    frames[-1].save(
        path, format="ICO", sizes=[(s, s) for s in sizes], append_images=frames[:-1]
    )


def write_svg() -> None:
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0">'
        f'<stop offset="0" stop-color="{MARK["bottom"]}"/>'
        f'<stop offset="1" stop-color="{MARK["top"]}"/>'
        "</linearGradient>"
        f'<clipPath id="c"><rect width="64" height="64" rx="{MARK["radius"]}"/></clipPath></defs>'
        '<g clip-path="url(#c)"><rect width="64" height="64" fill="url(#g)"/>'
        f'<path fill="#000" fill-rule="evenodd" d="{MARK["full"]}"/>'
        f'<path fill="#fff" d="{MARK["full_eye"]}"/>'
        "</g></svg>\n"
    )
    (OUT / "product_logo.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (16, 22, 24, 32, 48, 64, 128, 192, 256, 1024):
        save(f"product_logo_{size}.png", render(size))
    save("product_logo.png", render(128))
    save("product_logo_22_mono.png", render(22, mono=True))
    for name, size in (
        ("product_logo_name_22.png", 22),
        ("product_logo_name_22_2x.png", 44),
        ("product_logo_name_22_white.png", 22),
        ("product_logo_name_22_white_2x.png", 44),
    ):
        save(name, render(size))
    for folder, scale in (("default_100_percent", 1), ("default_200_percent", 2)):
        save(f"{folder}/product_logo_16.png", render(16 * scale))
        save(f"{folder}/product_logo_32.png", render(32 * scale))
        save(f"{folder}/product_logo_name_22.png", render(22 * scale))
        save(f"{folder}/product_logo_name_22_white.png", render(22 * scale))
    save("default_100_percent/linux/product_logo_16.png", render(16))
    save("default_100_percent/linux/product_logo_32.png", render(32))
    for size in (24, 48, 64, 128, 256):
        save(f"linux/product_logo_{size}.png", render(size))
    for name, size in (
        ("chrome_app_icon_192.png", 192),
        ("chrome_app_icon_32.png", 32),
        ("crosh_app_icon_256.png", 256),
        ("webstore_app_icon_128.png", 128),
        ("webstore_app_icon_16.png", 16),
    ):
        save(f"chromeos/{name}", render(size))
    app_sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
    for name in ("chromium.ico", "app_list.ico", "incognito.ico"):
        save_ico(f"win/{name}", app_sizes)
    for name in ("chromium_doc.ico", "chromium_pdf.ico"):
        save_ico(f"win/{name}", [16, 32, 48, 256])
    save("win/tiles/Logo.png", render(150))
    save("win/tiles/SmallLogo.png", render(70))
    write_svg()
    EXTENSION_ICONS.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 96, 128):
        render(size).save(EXTENSION_ICONS / f"{size}.png")
    print(f"Wrote GoatBrowser icons to {OUT} and {EXTENSION_ICONS}")


if __name__ == "__main__":
    main()
