"""Draw the Astra North Pole app icons with Pillow: the red and white striped pole with its gold ball, on snow,
under a night sky with the northern lights and a few stars. Run: python tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'icons'
OUT.mkdir(parents=True, exist_ok=True)
NIGHT_TOP = (11, 26, 68)
NIGHT_LOW = (58, 96, 190)
SNOW = (246, 249, 255)
RED = (207, 51, 43)
GOLD = (243, 194, 79)


def draw(size, maskable=False):
    S = 1024
    im = Image.new('RGB', (S, S), NIGHT_TOP)
    d = ImageDraw.Draw(im)
    # Sky: dark blue at the top, lighter towards the horizon.
    for y in range(S):
        k = min(1, y / (S * 0.72))
        d.line([(0, y), (S, y)], fill=tuple(int(NIGHT_TOP[i] + (NIGHT_LOW[i] - NIGHT_TOP[i]) * k * k) for i in range(3)))
    # Northern lights: soft green and violet bands, blurred.
    glow = Image.new('RGB', (S, S), (0, 0, 0))
    g = ImageDraw.Draw(glow)
    for x0, w, col in [(90, 150, (60, 240, 170)), (330, 110, (90, 255, 210)), (640, 170, (70, 235, 160)), (860, 90, (150, 110, 255))]:
        g.polygon([(x0, 90), (x0 + w, 60), (x0 + w + 70, 520), (x0 + 60, 560)], fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(46))
    im = Image.blend(im, Image.composite(glow, im, glow.convert('L').point(lambda v: min(255, int(v * 1.2)))), 0.55)
    d = ImageDraw.Draw(im)
    for x, y, r in [(170, 210, 7), (300, 120, 5), (760, 170, 8), (860, 330, 5), (120, 420, 5), (700, 80, 4), (520, 150, 4)]:
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 245))
    # Snow: two soft hills.
    d.ellipse((-260, 700, 700, 1300), fill=(214, 228, 250))
    d.ellipse((240, 730, 1300, 1400), fill=SNOW)
    k = 0.82 if maskable else 1.0       # keep the pole inside the safe circle of a maskable icon
    cx, top, bottom, w = S // 2, int(S / 2 - 290 * k), int(S / 2 + 330 * k), int(64 * k)
    # The pole: white, with red stripes on the slant.
    pole = Image.new('RGB', (w * 2, bottom - top), (255, 255, 255))
    pd = ImageDraw.Draw(pole)
    step = int(150 * k)
    for y in range(-step, bottom - top + step, step):
        pd.polygon([(0, y + step // 2), (w * 2, y), (w * 2, y + step // 2), (0, y + step)], fill=RED)
    shade = Image.new('L', (w * 2, bottom - top), 0)
    ImageDraw.Draw(shade).rectangle((int(w * 1.35), 0, w * 2, bottom - top), fill=60)
    pole = Image.composite(Image.new('RGB', pole.size, (120, 30, 40)), pole, shade)
    mask = Image.new('L', pole.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 2 - 1, bottom - top - 1), w // 2, fill=255)
    im.paste(pole, (cx - w, top), mask)
    d = ImageDraw.Draw(im)
    d.ellipse((cx - int(150 * k), bottom - int(40 * k), cx + int(150 * k), bottom + int(50 * k)), fill=SNOW)
    # The gold ball, with a glow and a highlight.
    r = int(96 * k)
    halo = Image.new('RGB', (S, S), (0, 0, 0))
    ImageDraw.Draw(halo).ellipse((cx - r * 2, top - r * 2 - r // 2, cx + r * 2, top + r * 2 - r // 2), fill=(255, 214, 120))
    halo = halo.filter(ImageFilter.GaussianBlur(60))
    im = Image.composite(Image.blend(im, halo, 0.5), im, halo.convert('L'))
    d = ImageDraw.Draw(im)
    d.ellipse((cx - r, top - r - r // 2, cx + r, top + r - r // 2), fill=GOLD)
    d.ellipse((cx - int(r * 0.55), top - int(r * 1.2), cx - int(r * 0.1), top - int(r * 0.75)), fill=(255, 236, 170))
    out = im.convert('RGBA')
    if not maskable:
        m = Image.new('L', (S, S), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, S - 1, S - 1), 210, fill=255)
        out.putalpha(m)
    return out.resize((size, size), Image.LANCZOS)


draw(512).save(OUT / 'icon-512.png')
draw(192).save(OUT / 'icon-192.png')
draw(512, maskable=True).save(OUT / 'icon-maskable-512.png')
draw(180, maskable=True).convert('RGB').save(OUT / 'apple-touch-icon-180.png')
draw(32).save(OUT / 'favicon-32.png')
print('icons written to', OUT)
