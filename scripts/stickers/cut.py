# Cuts the drawn sticker poses out with a smooth white edge, and makes a flat silhouette of each for "not earned yet".
# Usage: python3 scripts/stickers/cut.py [from] [to]   (concept/out/stickers/ and public/stickers/ unless you name others; needs Pillow)
import glob, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
DRAWN, DONE = (sys.argv[1:] + ['concept/out/stickers', 'public/stickers'][len(sys.argv) - 1:])[:2]; SIZE, EDGE = 352, 340

def grow(m, r):  # a round brush: blur, then threshold
    return m.filter(ImageFilter.GaussianBlur(r)).point(lambda v: 255 if v > 10 else 0)

def shrink(m, r):
    return ImageChops.invert(grow(ImageChops.invert(m), r))

def fill(m):  # no holes inside a sticker
    w, h = m.size; b = Image.new('L', (w + 2, h + 2), 0); b.paste(m, (1, 1)); ImageDraw.floodfill(b, (0, 0), 128)
    return b.crop((1, 1, w + 1, h + 1)).point(lambda v: 0 if v == 128 else 255)

def cut(path, flat):
    a = Image.open(path).convert('RGBA'); pad = 60; b = Image.new('RGBA', (a.width + 2 * pad, a.height + 2 * pad)); b.paste(a, (pad, pad))
    e = shrink(fill(grow(b.getchannel('A').point(lambda v: 255 if v > 110 else 0), 13)), 6)
    e = e.filter(ImageFilter.GaussianBlur(5)).point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.GaussianBlur(1.1))
    if flat:
        s = Image.new('RGBA', b.size, (206, 190, 201, 255)); s.putalpha(b.getchannel('A').point(lambda v: min(255, v * 2) if v > 60 else 0)); b = s
    o = Image.new('RGBA', b.size, (255, 255, 255, 0)); o.putalpha(e); o.alpha_composite(b); o = o.crop(e.getbbox()); k = EDGE / max(o.size)
    o = o.resize((round(o.width * k), round(o.height * k)), Image.LANCZOS); q = Image.new('RGBA', (SIZE, SIZE), (255, 255, 255, 0)); q.paste(o, ((SIZE - o.width) // 2, (SIZE - o.height) // 2)); return q

for path in sorted(glob.glob(DRAWN + '/*-[1-4].png')):
    name = os.path.basename(path)[:-4]
    cut(path, False).save(f'{DONE}/{name}.webp', quality=88, method=5); cut(path, True).save(f'{DONE}/{name}-gone.webp', quality=88, method=5); print(name)
