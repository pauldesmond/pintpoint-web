#!/usr/bin/env python3
"""Refuse a publish that declares a square card as a wide one.

X has two card types and neither shows a square image large AND uncropped:

  summary_large_image  renders large and CENTRE-CROPS to about 1.91:1
  summary              does not crop, and renders at roughly 120-144px square

Our cards are 1254x1254 with the lockup top left and the headline in the lower
third, which the share-card spec states plainly: "Never a crop of the square
one: the headline lives in the lower third and a wide crop cuts it in half."

On 22 December 2026 the 259 Red Dots post went out declaring
summary_large_image against a 1254x1254 card. X cropped to the middle band, so
the post showed the map with no lockup and no title, and X's own title bar sat
across the foot of the crop. The post had to be deleted. Every other post that
month declared summary; this one came in with a draft built from a different
shell and nothing checked it.

Note what the SAFE-ZONE guard could not do here. It scans the bottom rows of
the image for the brand cyan, which is the right test for a wide card, because
X's bar lands on the bottom of what it renders. On a square card declared wide,
X crops first, so its bar lands across the MIDDLE of our artwork and the rows
that guard reads are never shown. It passed this post. A guard aimed at the
wrong representation reports success with confidence.

  python3 scripts/check-card-type.py blog/<slug>.html
"""
import re
import subprocess
import sys
from pathlib import Path

# Within this fraction of square counts as square. A 1254x1254 card is 0.0;
# anything up to 10% off is still cropped through its own text by X.
SQUARE_TOLERANCE = 0.10


def meta(html, *names):
    for n in names:
        m = re.search(r'<meta\s+(?:name|property)="%s"\s+content="([^"]*)"' % re.escape(n), html)
        if m:
            return m.group(1)
    return None


def size(path):
    out = subprocess.run(
        ["python3", "-c",
         "import sys;from PIL import Image;w,h=Image.open(sys.argv[1]).size;print(w,h)",
         str(path)],
        capture_output=True, text=True)
    if out.returncode != 0:
        return None
    w, h = out.stdout.split()
    return int(w), int(h)


def main(argv):
    if len(argv) != 2:
        print(__doc__)
        return 2
    page = Path(argv[1])
    html = page.read_text(encoding="utf-8", errors="replace")

    card = meta(html, "twitter:card")
    if card != "summary_large_image":
        return 0

    url = meta(html, "twitter:image", "og:image")
    if not url:
        print(f"{page}: declares {card} but names no image.")
        return 1
    # Cache-busting query strings are part of the URL, not the path on disk.
    rel = url.split("pintpoint.co.uk/", 1)[-1].lstrip("/").split("?", 1)[0]
    img = None
    for cand in (Path(rel), Path.cwd() / rel, page.parent.parent / rel):
        if cand.exists():
            img = cand
            break
    if img is None:
        print("%s: cannot find %s on disk to measure." % (page, rel))
        return 1

    wh = size(img)
    if wh is None:
        print(f"{page}: cannot read {img}.")
        return 1
    w, h = wh
    off = abs(w - h) / max(w, h)
    if off <= SQUARE_TOLERANCE:
        print(f"{page}: declares summary_large_image against a {w}x{h} image "
              f"({off:.1%} off square).")
        print("  X centre-crops that to about 1.91:1, cutting the lockup off the")
        print("  top and the headline off the bottom.")
        print("  HOUSE DEFAULT: twitter:card = summary. Paul, 22 December 2026,")
        print("  after the 259 Red Dots post had to be deleted: stop cropping for")
        print("  X, do it the way where-the-pub-crawl-got-its-name was done.")
        print("  The only exception is a post with its own 1200x628 -x artwork,")
        print("  composed wide from the start; 18 posts have one and pass here.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
