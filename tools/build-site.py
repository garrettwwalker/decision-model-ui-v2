#!/usr/bin/env python3
"""Build the public website (penumbra.co: the landing page alone, no demo links).

The landing in the repo root is the one page you edit; served locally it keeps its demo links. This copies it and
the assets it uses into an output folder, drops everything marked <!-- demo --> ... <!-- /demo --> (links to the demo
pages, the mockup note), points the contact form at Formspree, and writes the CNAME GitHub Pages needs.

You don't need to run it: tools/githooks/pre-push runs it on every push to main and publishes the result to the
gh-pages branch, which GitHub Pages serves. To preview the public version locally:
    python3 tools/build-site.py . site     (site/ is git-ignored)

Usage: build-site.py [SOURCE_DIR] [OUT_DIR]   (defaults: the repo root, site/)
"""
import re
import shutil
import sys
from pathlib import Path

DOMAIN = "penumbra.co"
FORMSPREE = "https://formspree.io/f/mljnpqek"  # the form's endpoint from formspree.io, e.g. "https://formspree.io/f/abcdwxyz"; empty keeps the mockup message

HERE = Path(__file__).resolve().parent.parent
ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE
OUT = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else HERE / "site"
FILES = [
    "assets/css/base.css",
    "assets/css/landing.css",
    "assets/js/nav.js",       # also straightens quotes in the sans
    "assets/js/landing.js",
    "assets/img/sputnik.png",
    "assets/img/favicon.svg",
]

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)

for f in FILES:
    (OUT / f).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / f, OUT / f)
shutil.copytree(ROOT / "assets/fonts", OUT / "assets/fonts")

html = (ROOT / "index.html").read_text()
html, n = re.subn(r"[ \t]*<!-- demo -->.*?<!-- /demo -->(\n?)", "", html, flags=re.S)
if FORMSPREE:
    html = html.replace('<form class="contact__form" novalidate>',
                        f'<form class="contact__form" novalidate data-formspree="{FORMSPREE}">', 1)
(OUT / "index.html").write_text(html)

# every asset the page names must be there, and no demo page may be linked
for ref in re.findall(r'(?:href|src)="(assets/[^"]+)"', html):
    assert (OUT / ref).exists(), f"missing {ref}"
for ref in re.findall(r'href="([^"#:]+\.html)"', html):
    assert ref == "index.html", f"site links to a demo page: {ref}"

(OUT / ".nojekyll").write_text("")
(OUT / "CNAME").write_text(DOMAIN + "\n")

print(f"public site built in {OUT}: {n} demo blocks removed, form {'Formspree' if FORMSPREE else 'mockup'}")
