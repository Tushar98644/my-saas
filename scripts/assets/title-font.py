# The pages' title face (src/components/site/fonts/newsreader-*.woff2, title-font.ts): Google's Newsreader kept to what
# titles use, weight 400 at 18 px and up, a third of the whole face. The lean pages' own cut is title-font.mjs.
# uv run --with fonttools --with brotli scripts/assets/title-font.py <Google's newsreader .woff2> <out .woff2>
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

source, out = sys.argv[1:3]
font = instancer.instantiateVariableFont(TTFont(source), {"wght": 400, "opsz": (18, 18, 72)})
font.flavor = "woff2"
font.save(out)
