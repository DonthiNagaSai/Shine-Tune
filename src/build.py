#!/usr/bin/env python3
"""Build index.html.

Concatenates src/shell.html (markup + CSS) and the game modules under
src/game/ (game logic, joined in MODULES order),
inlines the Baloo 2 font subsets as base64 so the game works offline, and
wraps the result in a standalone HTML document.

The font package is not committed. Fetch it once with:

    mkdir -p src/font && cd src/font
    npm pack @fontsource-variable/baloo-2@5.3.0 && tar xzf *.tgz
"""
import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
FONT = SRC / "font" / "package"
SUBSETS = ("latin", "latin-ext", "devanagari")

# The game's source, in the order it is concatenated. They run inside one
# shared scope - the IIFE opened in shell.html - so order is load order:
# anything a module reads at the top level must already be defined above it.
GAME = SRC / "game"
MODULES = (
    "lang",      # LANGS, T, tr
    "world",     # K, SHOPS, PLAZAS and the rest of the static tables
    "chapters",  # the eight chapters, and what a chapter's state looks like
    "state",     # S, PS and the mutable world arrays
    "water",     # sharing the tank between washers and shops
    "plaza",     # enterPlaza: building a plaza from its PLAZAS row
    "live",      # liveState / restoreLive, recalc, the sequence and upgrades
    "fuel",      # Fuel & Go: underground storage, pumps, tanker deliveries
    "save",      # localStorage, offline earnings
    "sound",
    "helpers",   # toast, fly, burst and friends
    "goals",     # daily objectives and achievements
    "update",    # the per-frame simulation
    "staff",
    "hints",
    "draw",
    "shell",     # DOM wiring, input, the frame loop, boot
)


def game_source() -> str:
    """Return the game modules concatenated in MODULES order."""
    return "".join((GAME / f"{name}.js").read_text() for name in MODULES)


def font_faces() -> str:
    """Return @font-face rules with each woff2 subset inlined as a data URI."""
    css = (FONT / "wght.css").read_text()
    pattern = r"/\*\s*baloo-2-([a-z-]+)-wght-normal\s*\*/\s*(@font-face\s*\{.*?\})"
    rules = []
    for name, block in re.findall(pattern, css, re.S):
        if name not in SUBSETS:
            continue
        data = (FONT / "files" / f"baloo-2-{name}-wght-normal.woff2").read_bytes()
        b64 = base64.b64encode(data).decode()
        rng = re.search(r"unicode-range:\s*([^;]+);", block).group(1)
        rules.append(
            "@font-face{font-family:'Baloo 2';font-style:normal;font-display:swap;"
            "font-weight:400 800;"
            f"src:url(data:font/woff2;base64,{b64}) format('woff2');"
            f"unicode-range:{rng}}}"
        )
    if len(rules) != len(SUBSETS):
        raise SystemExit(f"expected {len(SUBSETS)} font subsets, found {len(rules)}")
    return "\n".join(rules)


HEAD_EXTRA = """<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#b7dba0">
<meta name="description" content="One washer. One empty lot. Build the busiest plaza in town.">
<style>
/* border-box matters here: :root carries both height:100% and the safe-area
   padding, so under content-box the insets are added to the height and the page
   ends up taller than the screen and shifted down by the status bar. Everything
   inside is overflow:hidden, so that surplus is unreachable and the bottom of a
   tall sheet - its close button included - sits below the glass. */
:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);color-scheme:light}
html,body{margin:0;height:100%}
img{max-width:100%}
[hidden]{display:none!important}
</style>"""


DEV_MARK = "const DEV_UNLOCK=false;/*DEVFLAG*/"


def main() -> None:
    dev = "--dev" in sys.argv
    shell = (SRC / "shell.html").read_text()
    body = game_source()
    if dev:
        if DEV_MARK not in body:
            raise SystemExit("--dev asked for but the flag is not where it should be")
        body = body.replace(DEV_MARK, "const DEV_UNLOCK=true;/*DEVFLAG*/")

    cut = shell.index("</style>") + len("</style>")
    head, markup = shell[:cut], shell[cut:]
    head = head.replace('<meta name="claude:viewport-fit-sides" content="cover">', "")

    page = markup + body
    if "/*FONTFACE*/" in head:
        head = head.replace("/*FONTFACE*/", font_faces())
    elif "/*FONTFACE*/" in page:
        page = page.replace("/*FONTFACE*/", font_faces())

    doc = (
        "<!doctype html>\n<html lang=\"en\">\n<head>\n"
        f"{HEAD_EXTRA}\n{head.strip()}\n"
        "</head>\n<body>\n"
        f"{page.strip()}\n"
        "</body>\n</html>\n"
    )
    out = ROOT / "index.html"
    out.write_text(doc)
    print(f"wrote {out.relative_to(ROOT)} ({len(doc) // 1024} KB)"
          + ("  *** DEVELOPMENT BUILD: every chapter unlocked ***" if dev else ""))


if __name__ == "__main__":
    main()
