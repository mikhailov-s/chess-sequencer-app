"""The pictures of the Lichess extension, made of the same parts as the devices of the site, so that both look alike:
   python scripts/extension-art.py
   It reads device/desk-case.webp (made by device/compose.py), so run it again when the devices get a new look.
   All numbers are px of the panel; the pictures are drawn K times as large and saved twice as large."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = f'{ROOT}/extension/art'; os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, f'{HERE}/device')
from relight import deep, edge, blur
# the functions of compose.py (glass, logo, marks, ...) without its work
src = open(f'{HERE}/device/compose.py').read().split("for k in (sys.argv")[0]; argv, sys.argv = sys.argv, ['compose.py', OUT]; P = {'__file__': f'{HERE}/device/compose.py'}; exec(compile(src, 'compose.py', 'exec'), P); sys.argv = argv
glass, logo, marks, rounded = P['glass'], P['logo'], P['marks'], P['rounded']
K = 3; W, H, WALL, PAD = 300, 262, 5, 1  # the case, its wall below, free px around
desk = Image.open(f'{ROOT}/device/desk-case.webp').convert('RGB')
GREEN = np.median(np.array(desk.crop((1420, 880, 2200, 892))).reshape(-1, 3), 0) * 1.12
# the knobs of the console: the big one, Tempo, one of the beat, one of the effects, with their radius
CAPS = [(2394, 181, 63), (1831, 160, 31), (1922, 159, 31), (1831, 267, 31)]
GEN = [(21.5 + 40.5 * (i % 3), 55.5 + 38.5 * (i // 3), 35, 33) for i in range(6)]
PLAY, PAUSE = (167.5, 55.5, 35, 33), (167.5, 94, 35, 33)
PLATES = [(12, 46, 144, 136), (152, 46, 218, 136), (226, 46, 288, 136), (12, 144, 288, 250)]; DIAL = (257, 81, 19)
SMALL = [(39.6 + 55.2 * (i % 5), 164 + 51 * (i // 5), 14.5) for i in range(10)]
q = lambda v: tuple(round(i * K) for i in v)
def case(w, h, r, plates=()):
    """a green case with everything around it see-through"""
    S = ((h + WALL + 2 * PAD) * K, (w + 2 * PAD) * K); box = tuple(v * K for v in (PAD, PAD, PAD + w, PAD + h)); rnd = np.random.default_rng(5)
    a = np.ones((*S, 3), 'float32') * GREEN.astype('float32'); g = blur(rnd.normal(0, 1, S), 1.2); c = blur(rnd.normal(0, 1, S), 30); a += (g / g.std() * 1.5 + c / c.std() * 1.5)[..., None]
    e = edge(S, box, r * K); a = deep(a, [e], [(box, r * K)], [(tuple((v + PAD) * K for v in p), 9 * K) for p in plates], WALL * K, .8, np.zeros(S, 'float32'))
    # a soft light edge where a section looks up to the lamp: at its right and lower side
    for p in plates:
        d, nx, ny = edge(S, tuple((v + PAD) * K for v in p), 9 * K); a += (np.exp(-((d - K * .4) / (K * .8)) ** 2) * np.clip(nx * .55 + ny * .85, 0, 1) * 30)[..., None] * np.array([.55, 1, .8])
    m = np.clip(.5 - e[0], 0, 1); low = m.copy()
    for i in range(WALL * K + 1): low = np.maximum(low, np.roll(m, i, 0))
    return Image.fromarray(a.clip(0, 255).astype('uint8')), Image.fromarray((low * 255).astype('uint8'))
def save(im, name, scale=2): im.resize((round(im.width * scale / K), round(im.height * scale / K)), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=88, method=6)
M = 7 * K  # the light around a key
def key(im, k, on=0, warm=0):
    x, y, w, h = q((k[0] + PAD, k[1] + PAD, k[2], k[3])); return glass(im, (x, y, w, h), M, 4 * K, on, warm), (x - M, y - M)
def lit(im, k):
    """a key that is on: the key and the light around it, without the metal"""
    g, _ = key(im, k, 1); w, h = g.size; cap = np.array(rounded((w, h), (M, M, w - M - 1, h - M - 1), 4 * K, .6)) / 255.; halo = np.array(rounded((w, h), (M, M, w - M, h - M), 4 * K).filter(ImageFilter.GaussianBlur(M * .36))) / 255.
    yy, xx = np.mgrid[:h, :w] + .5; halo *= np.clip(np.minimum.reduce([xx, yy, w - xx, h - yy]) / M * 1.3, 0, 1); c = np.where((cap > .02)[..., None], np.array(g).astype(float), np.array([255., 128, 50]))
    return Image.fromarray(np.dstack([c, np.maximum(cap, halo * .7) * 255]).clip(0, 255).astype('uint8'), 'RGBA')
im, alpha = case(W, H, 13, PLATES)
logo(im, (PAD + 15) * K, round((PAD + 24.5) * K), 30 * K, '#ece7d3')
# the knobs, each with a soft shadow of its own
for i, d in enumerate([DIAL] + SMALL):
    x, y, r = q((d[0] + PAD, d[1] + PAD, d[2])); X, Y, R = CAPS[0 if i == 0 else 1 if i == 1 else 2 if i < 6 else 3]; big = r / 57
    s = Image.new('L', im.size, 0); s.paste(255, (x - r, y - r), rounded((2 * r, 2 * r), (0, 0, 2 * r, 2 * r), r)); im.paste('#041a10', (round(4 * big), round(9 * big)), s.filter(ImageFilter.GaussianBlur(9 * big)).point(lambda v: v * 7 // 10))
    cap = desk.crop((X - R, Y - R, X + R, Y + R)).resize((2 * r, 2 * r), Image.LANCZOS); im.paste(cap, (x - r, y - r), rounded(cap.size, (2, 2, 2 * r - 3, 2 * r - 3), r, 1))
bare = im.copy()
for k in GEN + [PAUSE, PLAY]:
    g, at = key(bare, k, 0, k is PLAY); w, h = g.size
    im.paste(g, at, rounded((w, h), (M - 1, M - 1, w - M, h - M), 4 * K, .6))
im.putalpha(alpha); save(im, 'case'); save(lit(bare, GEN[0]), 'key'); [save(marks([(0, 0)], [c], r, (n, n), 1), name, K) for name, c, r, n in (('mark', '#efecdf', DIAL[2], 44), ('pale', '#efecdf', 14.5, 32), ('dark', '#241711', 14.5, 32))]
small, alpha = case(46, 46, 11); mark = Image.open(f'{HERE}/device/src/logo.png').convert('L'); full = np.array(mark).max(0) > 20; gap = np.flatnonzero(~full); mark = mark.crop((0, 0, gap[gap > mark.width // 8][0], mark.height)); mark = mark.crop(mark.getbbox())
h = 32 * K; mark = mark.resize((round(mark.width * h / mark.height), h), Image.LANCZOS); small.paste('#ece7d3', (small.width // 2 - mark.width // 2, round((PAD + 23) * K - h / 2)), mark); small.putalpha(alpha); save(small, 'small')
