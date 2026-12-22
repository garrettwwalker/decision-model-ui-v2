#!/usr/bin/env python3
"""Build the public website (the landing page alone) into site/.

The landing in the repo root stays the source. This copies it and the assets it uses into site/,
drops everything marked <!-- demo --> ... <!-- /demo --> (links to the demo pages, the mockup note),
points the contact form at EMAIL, and writes the CNAME GitHub Pages needs for DOMAIN.

Run it after changing the landing, commit site/, then publish it to the gh-pages branch GitHub Pages serves:
    python3 tools/build-site.py
    git subtree push --prefix site origin gh-pages
"""
import re
import shutil
from pathlib import Path

DOMAIN = "penumbra.co"  # e.g. "penumbra.ai"; leave empty until the domain is set up
EMAIL = "garrett.w.walker@gmail.com"   # where briefing requests go, e.g. "hello@penumbra.ai"

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site"
FILES = [
    "assets/css/base.css",
    "assets/css/landing.css",
    "assets/js/nav.js",       # also straightens quotes in the sans
    "assets/js/landing.js",
    "assets/img/sputnik.png",
]

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

for f in FILES:
    (OUT / f).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / f, OUT / f)
shutil.copytree(ROOT / "assets/fonts", OUT / "assets/fonts")

html = (ROOT / "index.html").read_text()
html, n = re.subn(r"[ \t]*<!-- demo -->.*?<!-- /demo -->(\n?)", "", html, flags=re.S)
if EMAIL:
    html = html.replace('<form class="contact__form" novalidate>',
                        f'<form class="contact__form" novalidate data-to="{EMAIL}">', 1)
(OUT / "index.html").write_text(html)

# every asset the page names must be in site/
for ref in re.findall(r'(?:href|src)="(assets/[^"]+)"', html):
    assert (OUT / ref).exists(), f"missing {ref}"
for ref in re.findall(r'href="([^"#:]+\.html)"', html):
    assert ref == "index.html", f"site links to a demo page: {ref}"

(OUT / ".nojekyll").write_text("")
if DOMAIN:
    (OUT / "CNAME").write_text(DOMAIN + "\n")

print(f"site/ built: {n} demo blocks removed, domain {DOMAIN or '(none)'}, email {EMAIL or '(none)'}")
