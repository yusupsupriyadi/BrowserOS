#!/usr/bin/env python3
"""Render GoatBrowser's browser icons from the extension's mark paths.

The Orbit arrow mark lives once, in
packages/browseros-agent/apps/claw-app/components/brand/goat-mark-paths.ts
(copied from goatbrowser-ui.figcraft). This script draws it white on the moss
tile with the proportions of the FigCraft icon export (tile corner 22% of the
side, mark box 61% from 32 px up, larger and simpler below 32 px) and writes
every file bos_build copies for the goatbrowser product into
resources/goatbrowser/icons/. Run it again after the mark changes:

    uv run python tools/goatbrowser_icons.py
"""

import re
from pathlib import Path

from PIL import Image, ImageDraw

PACKAGE_ROOT = Path(__file__).resolve().parents[1]
MARK_SOURCE = (
    PACKAGE_ROOT.parent
    / "browseros-agent/apps/claw-app/components/brand/goat-mark-paths.ts"
)
OUT = PACKAGE_ROOT / "resources/goatbrowser/icons"

MOSS = (0x3F, 0x6B, 0x3A, 255)
WHITE = (255, 255, 255, 255)
VIEWBOX = 64.0
SUPERSAMPLE = 8


def _read_mark() -> tuple[
    list[list[tuple[float, float]]],
    list[list[tuple[float, float]]],
    tuple[float, float],
]:
    text = MARK_SOURCE.read_text(encoding="utf-8")

    def path(name: str) -> list[list[tuple[float, float]]]:
        match = re.search(rf"{name}\s*=\s*'([^']+)'", text)
        if not match:
            raise SystemExit(f"{name} not found in {MARK_SOURCE}")
        polygons: list[list[tuple[float, float]]] = []
        # The exported paths use only absolute M, L and Z commands.
        for chunk in re.findall(r"M[^Z]+Z", match.group(1)):
            numbers = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", chunk)]
            polygons.append(list(zip(numbers[0::2], numbers[1::2])))
        return polygons

    offset = re.search(r"translate\(([\d.]+) ([\d.]+)\)", text)
    if not offset:
        raise SystemExit("GOAT_MARK_OFFSET not found")
    return (
        path("GOAT_MARK_FULL_PATH"),
        path("GOAT_MARK_SIMPLE_PATH"),
        (float(offset.group(1)), float(offset.group(2))),
    )


FULL, SIMPLE, OFFSET = _read_mark()


def _mark_box_fraction(size: int) -> float:
    if size <= 16:
        return 0.80
    if size < 32:
        return 0.70
    return 0.61


def render(size: int, *, tile=MOSS, mark=WHITE, knockout: bool = False) -> Image.Image:
    """One icon at `size` px: rounded moss tile with the white mark."""
    big = size * SUPERSAMPLE
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        (0, 0, big - 1, big - 1), radius=round(big * 0.22), fill=tile
    )
    polygons = SIMPLE if size < 32 else FULL
    box = big * _mark_box_fraction(size)
    origin = (big - box) / 2
    scale = box / VIEWBOX
    fill = (0, 0, 0, 0) if knockout else mark
    for polygon in polygons:
        points = [
            (origin + (x + OFFSET[0]) * scale, origin + (y + OFFSET[1]) * scale)
            for x, y in polygon
        ]
        draw.polygon(points, fill=fill)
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
    def d(polygons):
        return "".join(
            "M" + "L".join(f"{x:g} {y:g}" for x, y in polygon) + "Z"
            for polygon in polygons
        )

    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect width="64" height="64" rx="14.08" fill="#3F6B3A"/>'
        f'<g transform="translate({32 - 32 * 0.61:g} {32 - 32 * 0.61:g}) scale(0.61)">'
        f'<path transform="translate({OFFSET[0]:g} {OFFSET[1]:g})" fill="#FFFFFF" d="{d(FULL)}"/>'
        "</g></svg>\n"
    )
    (OUT / "product_logo.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (16, 22, 24, 32, 48, 64, 128, 192, 256, 1024):
        save(f"product_logo_{size}.png", render(size))
    save("product_logo.png", render(128))
    save("product_logo_22_mono.png", render(22, tile=WHITE, knockout=True))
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
    print(f"Wrote GoatBrowser icons to {OUT}")


if __name__ == "__main__":
    main()
