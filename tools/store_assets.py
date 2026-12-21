#!/usr/bin/env python3
"""Rebuild the Google Play listing assets in store/assets/.

Two groups of assets, with different requirements:

  feature-graphic-1024x500.png  1024x500, RGB, NO alpha channel
  play-icon-512.png              512x512, RGBA — the icon is the one asset
                                 that must keep its alpha
  screenshot-*.png               1080x1920 (9:16), RGB, NO alpha

The 9:16 shape matters. Play's documented limit on how far the long side may
exceed the short side is reported inconsistently (2.0x in some places, 2.3x in
others), and a phone's native capture is often 2.2x. 1080x1920 is 1.78x, which
is inside every version of the rule and is also the size Google recommends.

Usage
-----
    python3 tools/store_assets.py            # graphics only (needs Pillow)
    python3 tools/store_assets.py --shots    # also re-render the screenshots

The --shots path needs Playwright with Chromium:

    pip install playwright && playwright install chromium

Screenshots render the repo's index.html headlessly, so they always match the
committed build. They do show early-game play; real captures taken on a phone
with actual progress will sell the game better and should replace them.
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
except ImportError:
    sys.exit("Pillow is required:  pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "app" / "resources"
OUT = ROOT / "store" / "assets"

TEAL_TOP = (30, 52, 56)
GOLD = (255, 207, 102)
CREAM = (235, 243, 240)
MUTED = (168, 199, 193)

TITLE = "Shine & Tune"
TAGLINE = "Wash. Fix. Serve."
SUBLINE = "Build the busiest plaza in town."

# Poppins is a stand-in for the game's Baloo 2. Any rounded bold face works;
# the first path that exists wins, so add your own at the front if you prefer.
FONT_CANDIDATES = {
    "bold": [
        "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf",
        "/Library/Fonts/Poppins-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Futura.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
    ],
    "medium": [
        "/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf",
        "/Library/Fonts/Poppins-Medium.ttf",
        "/System/Library/Fonts/Supplemental/Futura.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
    ],
}


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_CANDIDATES[weight]:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    raise SystemExit(
        f"No font found for '{weight}'. Install Poppins, or add a path to "
        f"FONT_CANDIDATES in {__file__}."
    )


def build_feature_graphic() -> Path:
    """1024x500 banner: title block left, transparent plaza art right."""
    w, h = 1024, 500
    img = Image.new("RGB", (w, h))
    draw = ImageDraw.Draw(img)

    # Deep teal, lifting slightly down and to the right.
    for y in range(h):
        for seg in range(0, w, 256):
            t, u = y / h, seg / w
            draw.rectangle(
                [seg, y, seg + 256, y + 1],
                fill=(
                    int(TEAL_TOP[0] + 12 * t + 8 * u),
                    int(TEAL_TOP[1] + 16 * t + 10 * u),
                    int(TEAL_TOP[2] + 14 * t + 9 * u),
                ),
            )

    # Soft glow behind the artwork so it sits in the scene rather than on it.
    glow = Image.new("RGB", (w, h), TEAL_TOP)
    ImageDraw.Draw(glow).ellipse([690, 70, 1010, 430], fill=(54, 88, 80))
    img.paste(glow.filter(ImageFilter.GaussianBlur(60)), (0, 0), Image.new("L", (w, h), 70))

    # The adaptive foreground is the artwork on transparency — exactly what we
    # want here. icon.png has the green baked in and would read as a pasted box.
    art = Image.open(RES / "icon-foreground.png").convert("RGBA")
    bbox = art.getchannel("A").getbbox()
    if bbox:
        art = art.crop(bbox)
    art.thumbnail((400, 400), Image.LANCZOS)
    img.paste(art, (w - 250 - art.width // 2, (h - art.height) // 2), art)

    draw = ImageDraw.Draw(img)
    draw.text((60, 148), TITLE, font=font("bold", 76), fill=GOLD)
    draw.text((64, 246), TAGLINE, font=font("medium", 37), fill=CREAM)
    draw.text((64, 302), SUBLINE, font=font("medium", 27), fill=MUTED)

    path = OUT / "feature-graphic-1024x500.png"
    img.save(path)  # RGB, so no alpha channel is written
    return path


def build_listing_icon() -> Path:
    """512x512 RGBA. Uses the full-bleed icon, not the padded foreground."""
    icon = Image.open(RES / "icon.png").convert("RGBA").resize((512, 512), Image.LANCZOS)
    path = OUT / "play-icon-512.png"
    icon.save(path)
    return path


SHOT_SCRIPT = r"""
import asyncio, os
from playwright.async_api import async_playwright

PAGE = "file://%s"
OUT = "%s"

def launch_args():
    for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(p):
            return {"executable_path": p}
    return {}

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(**launch_args(),
                                           args=["--no-sandbox", "--use-gl=swiftshader"])
        # 540x960 at 2x device scale == 1080x1920 output.
        page = await browser.new_page(viewport={"width": 540, "height": 960},
                                      device_scale_factor=2)
        await page.goto(PAGE)
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/screenshot-01-title.png")
        await page.click("#goBtn")
        await page.wait_for_timeout(12000)
        await page.screenshot(path=f"{OUT}/screenshot-02-early.png")
        await page.wait_for_timeout(14000)
        await page.screenshot(path=f"{OUT}/screenshot-03-built.png")
        for button, name in (("#upBtn", "04-upgrades"), ("#mapBtn", "05-plazas")):
            try:
                await page.click(button, timeout=4000)
                await page.wait_for_timeout(1800)
                await page.screenshot(path=f"{OUT}/screenshot-{name}.png")
                await page.keyboard.press("Escape")
                await page.wait_for_timeout(900)
            except Exception as exc:
                print(f"  {button}: {exc}".split(chr(10))[0])
        await page.wait_for_timeout(8000)
        await page.screenshot(path=f"{OUT}/screenshot-06-busy.png")
        await browser.close()

asyncio.run(main())
"""


def build_screenshots() -> None:
    try:
        import playwright  # noqa: F401
    except ImportError:
        sys.exit("Playwright is required for --shots:\n"
                 "    pip install playwright && playwright install chromium")
    script = SHOT_SCRIPT % (ROOT / "index.html", OUT)
    subprocess.run([sys.executable, "-c", script], check=True)


def verify() -> int:
    """Check every asset against Play's rules. Returns an exit code."""
    problems = []
    for path in sorted(OUT.glob("*.png")):
        img = Image.open(path)
        w, h = img.size
        has_alpha = img.mode in ("RGBA", "LA", "P")
        name = path.name

        if name.startswith("screenshot-"):
            if (w, h) != (1080, 1920):
                problems.append(f"{name}: {w}x{h}, want 1080x1920")
            if has_alpha:
                problems.append(f"{name}: has an alpha channel, Play wants none")
            ratio = max(w, h) / min(w, h)
            if ratio > 2.0:
                problems.append(f"{name}: ratio {ratio:.2f} exceeds 2.0")
        elif name.startswith("feature-graphic"):
            if (w, h) != (1024, 500):
                problems.append(f"{name}: {w}x{h}, want 1024x500")
            if has_alpha:
                problems.append(f"{name}: has an alpha channel, Play wants none")
        elif name.startswith("play-icon"):
            if (w, h) != (512, 512):
                problems.append(f"{name}: {w}x{h}, want 512x512")
            if not has_alpha:
                problems.append(f"{name}: needs an alpha channel")

        if path.stat().st_size > 8 * 1024 * 1024:
            problems.append(f"{name}: over Play's 8 MB limit")

        print(f"  {name:<34} {w}x{h} {img.mode}")

    shots = len(list(OUT.glob("screenshot-*.png")))
    if shots < 2:
        problems.append(f"only {shots} screenshots; Play needs at least 2 (3+ for games)")

    if problems:
        print("\nProblems:")
        for p in problems:
            print(f"  - {p}")
        return 1
    print(f"\nAll assets valid. {shots} screenshots.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--shots", action="store_true",
                        help="re-render the screenshots (needs Playwright)")
    parser.add_argument("--verify-only", action="store_true",
                        help="check the existing assets and build nothing")
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)

    if not args.verify_only:
        print(f"feature graphic -> {build_feature_graphic().name}")
        print(f"listing icon    -> {build_listing_icon().name}")
        if args.shots:
            print("screenshots     -> rendering...")
            build_screenshots()

    print("\nChecking assets against Play's rules:")
    return verify()


if __name__ == "__main__":
    raise SystemExit(main())
