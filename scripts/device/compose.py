"""Turns the two pictures of the devices (src/desk.jpg, src/phone.jpg, made by an image model, screens and keys empty)
   into the files of device/: the case with the logo, the keys with light in them, the marks of the knobs, the switch.
   python compose.py <device/>
   All numbers are px of the pictures. It prints where things are in px of the layout, for device.css."""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from relight import relight
HERE = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]
def save(im, name, q=88): im.save(f'{out}/{name}.webp', quality=q, method=6)
def more(a, at, n, axis=0, fold=1):
    """n more rows (or columns) where nothing but metal and glass goes through: the strip before `at`, there and back"""
    a = np.moveaxis(a, axis, 0)
    if not fold:
        # no room for that: the last 8 rows pulled long, with a grain
        s = np.array(Image.fromarray(a[at - 8:at]).resize((a.shape[1], n + 8), Image.BICUBIC)).astype(float) + np.random.default_rng(2).normal(0, 2, (n + 8, a.shape[1], 1))
        return np.moveaxis(np.concatenate([a[:at - 8], s.clip(0, 255).astype('uint8'), a[at:]]), 0, axis)
    b = n // (2 * fold); s = a[at - b:at]
    return np.moveaxis(np.concatenate([a[:at], *([s[::-1], s] * fold), a[at:]]), 0, axis)
def less(a, cuts):
    """the picture without these columns (from, how many); on each seam one side goes over into the other"""
    for x, n in sorted(cuts, reverse=True):
        f = min(5, n // 2); t = (np.arange(2 * f) + .5)[None, :, None] / (2 * f); mid = a[:, x - f:x + f] * (1 - t) + a[:, x + n - f:x + n + f] * t
        a = np.concatenate([a[:, :x - f], mid.astype('uint8'), a[:, x + n + f:]], 1)
    return a
def rounded(size, box, r, soft=.8):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle(box, r, fill=255); return m.filter(ImageFilter.GaussianBlur(soft))
def feather(im, e):
    im = im.convert('RGB'); im.putalpha(rounded(im.size, (e, e, im.width - 1 - e, im.height - 1 - e), e, e / 2.6)); return im
def glass(im, q, m, r, on=0, warm=0):
    """a key with a smoky see-through cap in a thin metal frame, as it is without light and with a lamp under it.
    q: x, y, w, h; m: how far the light on the metal around goes; warm: the cap is of orange plastic"""
    x, y, w, h = q; a = np.array(im.crop((x - m, y - m, x + w + m, y + h + m)).convert('RGB')).astype(float); H, W = a.shape[:2]; s = (w / 104) ** .6
    yy, xx = np.mgrid[:H, :W] + .5; px, py = xx - W / 2, yy - H / 2; C = lambda *v: np.array(v, float); L = lambda v: np.asarray(v, float)[..., None]
    def box(e, r):
        """how far a dot is from the edge of the key that is e smaller, less than 0 inside, and which way is down there: -1 at the top edge, 1 at the bottom one"""
        u, v = np.abs(px) - (w / 2 - e - r), np.abs(py) - (h / 2 - e - r); U, V = np.maximum(u, 0), np.maximum(v, 0); n = np.hypot(U, V)
        return n + np.minimum(np.maximum(u, v), 0) - r, np.where(n > 0, V / np.maximum(n, 1e-6), v > u) * np.sign(py)
    def lay(c, d, soft=1.): t = np.clip(.5 - d / soft, 0, 1)[..., None]; a[:] = a * (1 - t) + c * t
    if on:
        halo = np.array(rounded((W, H), (m, m, m + w, m + h), r).filter(ImageFilter.GaussianBlur(m * .36))) / 255.; halo *= np.clip(np.minimum.reduce([xx, yy, W - xx, H - yy]) / m * 1.3, 0, 1)
        a[:] = 255 - (255 - a) * (1 - L(halo) * .7 * C(1, .36, .04))
    lay(C(9, 10, 11), box(0, r)[0])
    # the frame: a round rim, its outer half catches the light at the top, its inner half at the bottom
    d, n = box(1.2 * s, r - s); lay(L(66 - 62 * n) * C(1, .99, .95), d); d, n = box(3.4 * s, r - 3 * s); lay(L(50 + 30 * n) * C(1, .99, .95) + on * C(62, 20, 0), d, 1.6)
    lay(C(70, 22, 4) if on else C(8, 8, 10), box(5.6 * s, r - 4 * s)[0])
    d, n = box(7.4 * s, r - 5 * s); up, down = np.clip(-n, 0, 1), np.clip(n, 0, 1); far = np.clip(np.hypot(px / w, py / h) * 1.5, 0, 1)
    if on: wall, face = C(238, 92, 18) + L(up) * C(17, 74, 60) + L(down) * C(14, 40, 22), L(1 - far) * C(253, 134, 36) + L(far) * C(232, 80, 10)
    else: k = C(1.5, .66, .44) if warm else C(1, 1.01, 1.05); wall, face = L(70 + 34 * up + 16 * down) * k, L(70 - 26 * (py / h + .5) + 10 * np.clip(1 - np.hypot(px / w * 1.6, (py / h + .42) * 3), 0, 1)) * k
    lay(wall, d); d = box(14 * s, max(3, r - 9 * s))[0]; lay(wall * (.72 if on else .5), d, 2.4); lay(face, d + 1.3 * s, 3)
    return Image.fromarray(a.clip(0, 255).astype('uint8'))
def column(ims):
    s = Image.new('RGBA', (ims[0].width, sum(i.height for i in ims))); y = 0
    for i in ims: s.paste(i, (0, y)); y += i.height
    return s
def mark(d, cx, cy, r, a, col):
    """the line on the cap of a knob; a: degrees, 0 is up"""
    a = math.radians(a - 90); u, v = math.cos(a), math.sin(a); w = r * .13; p, q = r * .36, r * .84
    d.line((cx + u * p, cy + v * p, cx + u * q, cy + v * q), fill=col, width=round(w))
    for t in (p, q): d.ellipse((cx + u * t - w / 2, cy + v * t - w / 2, cx + u * t + w / 2, cy + v * t + w / 2), fill=col)
def marks(centres, cols, r, cell, u, k=2):
    """41 rows for the angles, a cell for each knob. centres: px of the picture from the middle of the cell; u: layout px in a px of the picture"""
    w, h = cell[0] * k, cell[1] * k; n = len(centres); big = Image.new('RGBA', (w * n * 3, h * 41 * 3)); d = ImageDraw.Draw(big)
    for i in range(41):
        for j, (dx, dy) in enumerate(centres): mark(d, (w * (j + .5) + dx * u * k) * 3, (h * i + 30 / 60 * h + dy * u * k) * 3, r * u * k * 3, -135 + i * 6.75, cols[j])
    return big.resize((w * n, h * 41), Image.LANCZOS)
def logo(im, x, y, h, col, under=None):
    """the logo printed on the metal (src/logo.png is its shape) from x to the right, y: the middle of the sign, h: how high the whole of it is; under: a light edge below it.
    The sign is smaller than in the file: the two lines of the text are 1.05 of it, the gap is .2 of it, and its middle is between the top of the capitals and the lower line"""
    m = Image.open(f'{HERE}/src/logo.png').convert('L'); full = np.array(m).max(0) > 20; gap = np.flatnonzero(~full); cut = gap[gap > m.width // 8][0]; text = cut + np.flatnonzero(full[cut:])[0]
    t = m.crop((text, 0, m.width, m.height)); t = t.crop(t.getbbox()); s = m.crop((0, 0, cut, m.height)); k = t.height / 1.05 / s.height; s = s.resize((round(cut * k), round(s.height * k)), Image.LANCZOS)
    top = round(s.height / 2 - t.height * .432); m = Image.new('L', (round(s.width + s.height * .2) + t.width, top + t.height)); m.paste(s, (0, 0)); m.paste(t, (m.width - t.width, top))
    k = h / m.height; y = round(y - s.height * k / 2); m = m.resize((round(m.width * k), h), Image.LANCZOS)
    if under: im.paste(under, (x, y + 2), m.point(lambda v: v * 4 // 10))
    im.paste(col, (x, y), m.point(lambda v: v * 9 // 10))
def plain(a, x0, x1, y0, y1, grain):
    """nothing but the painted metal from x0 to x1: its colour goes over from the left side to the right one, its grain is from a free place (x, y)"""
    n, w, h = 10, x1 - x0, y1 - y0; A = a.astype(float); g = np.linspace(0, 1, w)[None, :, None]; L, R = A[y0:y1, x0 - n:x0].mean(1, keepdims=True), A[y0:y1, x1:x1 + n].mean(1, keepdims=True)
    q = A[grain[1]:grain[1] + h, grain[0]:grain[0] + 240]; q = q - np.array(Image.fromarray(q.astype('uint8')).filter(ImageFilter.GaussianBlur(9))); q[np.abs(q) > 12] = 0; q = np.concatenate([q, q[:, ::-1]] * (w // 480 + 1), 1)[:, :w]
    a[y0:y1, x0:x1] = (L * (1 - g) + R * g + q).clip(0, 255).astype('uint8')
def put(im, p, x, y, mask):
    """the piece p of the case in another place, in the light of that place: its edge tells how much lighter or darker"""
    P = np.array(p.convert('RGB')).astype(float); T = np.array(im.crop((x, y, x + p.width, y + p.height))).astype(float); rim = lambda v: np.median(np.concatenate([v[:4].reshape(-1, 3), v[-4:].reshape(-1, 3)]), 0)
    im.paste(Image.fromarray((P * (rim(T) + 6) / (rim(P) + 6)).clip(0, 255).astype('uint8')), (x, y), mask)
def soft(p, e): return rounded(p.size, (e, e, p.width - 1 - e, p.height - 1 - e), e, e / 2.4)
def brown(p, x0=0):
    """the red cable of this piece (from x0 on) in brown: a cable has one colour at both of its ends"""
    b = np.array(p.convert('RGB')).astype(float); q = np.clip((b[..., :1] - b[..., 1:2] - 8) / 16, 0, 1); q[:, :x0] = 0
    return Image.fromarray((b * (1 - q) + b.mean(2, keepdims=True) * np.array([1.22, 1, .72]) * q).clip(0, 255).astype('uint8'))
def board(im, src):
    """the face of the board's case: the windows of the names at its right side and shorter, three holes of the loudspeaker at the top in the very middle,
    and below on the left a socket with a cable that leaves to the left and an empty one, in one row with the switches. src: the picture before"""
    a = np.array(im); name, holes = Image.fromarray(less(np.array(src.crop((517, 126, 1087, 238))), [(200, 160)])), src.crop((118, 1398, 174, 1416)).resize((90, 29), Image.LANCZOS)
    # the desk above the case where the cable was: the piece beside it, in a mirror
    d = a[:62, 1000:1110][:, ::-1].copy(); desk = a[:62].copy(); plain(a, 512, 1226, 0, 254, (240, 0)); a[:62] = desk; t = np.clip(np.minimum(np.arange(110), 109 - np.arange(110)) / 10, 0, 1)[None, :, None]; a[:62, 1110:1220] = (desk[:, 1110:1220] * (1 - t) + d * t).astype('uint8')
    plain(a, 104, 1214, 1362, 1506, (240, 92)); im.paste(Image.fromarray(a))
    # all of the upper strip stands on its middle line, 165
    for y in (110, 1386): put(im, name, 834, y, soft(name, 5))
    put(im, holes, 659 - 45, 165 - 14, soft(holes, 2))
    # the plug of the console, in a mirror; its cable is laid over the edge of the case
    W = src.width; flip = src.copy(); flip.paste(brown(src.crop((2426, 777, W, 873))), (2426, 777)); flip = flip.transpose(Image.FLIP_LEFT_RIGHT); c = W - 2374; X = 146; plug = flip.crop((c - 96, 778, c + 50, 876)); put(im, plug, X - 96, 1441 - 47, soft(plug, 6))
    cord = flip.crop((0, 796, X - 74, 836)); n = Image.new('L', cord.size, 0); ImageDraw.Draw(n).rectangle((0, 4, cord.width, 34), fill=255); sh = Image.new('L', (cord.width, 70), 0); ImageDraw.Draw(sh).rectangle((0, 20, cord.width, 46), fill=150)
    im.paste('#050706', (0, 1412), sh.filter(ImageFilter.GaussianBlur(6))); im.paste(cord, (0, 1441 - 29), n.filter(ImageFilter.GaussianBlur(.7)))
    jack = Image.open(f'{HERE}/src/jack.jpg'); m = Image.new('L', jack.size, 0); ImageDraw.Draw(m).polygon([(40, 200), (118, 53), (279, 53), (357, 200), (283, 342), (117, 342)], fill=255); m = m.resize((92, 92), Image.LANCZOS)
    im.paste('#06150e', (258 - 43, 1441 - 41), m.filter(ImageFilter.GaussianBlur(5)).point(lambda v: v * 7 // 10)); im.paste(jack.resize((92, 92), Image.LANCZOS).point(lambda v: v * 15 // 16), (258 - 46, 1441 - 46), m)
def order(a, bands):
    """the rows of the picture in another order. bands: (from, to) in the order they come. Each one takes the light of the place where it lands, and its seams are soft.
    Also gives the function that tells where a row is now"""
    F = 5; rim = lambda s: np.median(s[:, 200:1000].reshape(-1, 3), 0) + 6; o, where, y = a[bands[0][0]:bands[0][1]].astype(float), [], 0
    for i, (p, q) in enumerate(bands):
        s = a[p:q].astype(float)
        if i:
            # the metal above tells the light at the top of a band that moved; it goes over into its own light at the end
            if p != bands[i - 1][1]: k = np.clip(rim(o[-4:]) / rim(s[:4]), .8, 1.25); g = np.linspace(1, 0, q - p)[:, None, None]; s *= 1 + (k - 1) * g
            g = (np.arange(F) + .5)[:, None, None] / F; s[:F] = a[bands[i - 1][1]:bands[i - 1][1] + F] * (1 - g) + s[:F] * g; o = np.concatenate([o, s])
        where.append((p, q, y - p)); y += q - p
    return o.clip(0, 255).astype('uint8'), lambda v: v + next(d for p, q, d in where if p <= v < q)
def sockets(im):
    """the lower right corner of the console: a lower window of the move and two sockets with cables one above the other"""
    plug = im.crop((2326, 777, im.width, 873)); foot = im.crop((2292, 704, 2482, 760))
    def clear(y0, y1):
        a = np.array(im).transpose(1, 0, 2).copy(); plain(a, y0, y1, 2290, 2492, (94, 240)); im.paste(Image.fromarray(a.transpose(1, 0, 2)))
    clear(768, 886); im.paste(foot, (2292, 652)); clear(708, 772)
    m = Image.new('L', plug.size, 0); ImageDraw.Draw(m).rectangle((6, 6, plug.width, plug.height - 7), fill=255); m = m.filter(ImageFilter.GaussianBlur(2.5))
    # the shadow of the upper cable goes out softly where the lower piece begins
    fade = m.copy(); fade.paste(0, (0, 0, plug.width, 14)); g = Image.linear_gradient('L').resize((plug.width, 14)); fade.paste(Image.composite(g, fade.crop((0, 0, plug.width, 14)), m.crop((0, 8, plug.width, 22))), (0, 0))
    for p, y, k in ((brown(plug, 100), 748, m), (plug, 833, fade)): im.paste(p, (2326, y - 48), k)
def quiet(a, box):
    """the cable in this box darker and greyer, so that it does not call for attention"""
    x0, y0, x1, y1 = box; c = a[y0:y1, x0:x1].astype(float); q = np.clip((c[..., :1] - c[..., 1:2] - 12) / 26, 0, 1); g = c.mean(2, keepdims=True)
    a[y0:y1, x0:x1] = (c * (1 - q) + (c * .62 + g * .38) * .74 * q).astype('uint8')
def tail(im, edge, n, bend):
    """a cable that leaves the picture goes on to the edge of the window. edge: middle and half of its width at the edge;
    the last 40 px of the picture come first, so the two lie one on the other. The cable runs to the right"""
    c, h = edge; a = np.array(im.convert('RGB')).astype(float); W = a.shape[1]; S = 40; cord = a[c - h:c + h + 1, W - S:]
    # the weave repeats: the step at which the strip is most like itself
    g = a[c - h:c + h + 1, W - 120:].mean(2); p = min(range(24, 60), key=lambda q: np.abs(g[:, q:] - g[:, :-q]).mean())
    strip = a[c - h:c + h + 1, W - p:]; cord = np.concatenate([cord] + [strip] * (n // p + 1), 1)[:, :S + n]; P = 90
    o = Image.new('RGBA', (S + n, 2 * P + bend)); px = np.zeros((2 * P + bend, S + n, 4)); sh = np.zeros(px.shape[:2]); yy = np.arange(px.shape[0])
    for x in range(S + n):
        t = np.clip((x - S) / n, 0, 1); y = P + bend * t * t * (3 - 2 * t); d = yy - y
        px[:, x, :3] = np.stack([np.interp(d + h, np.arange(2 * h + 1), cord[:, x, j]) for j in range(3)], 1); px[:, x, 3] = np.clip(h + .5 - np.abs(d), 0, 1); sh[:, x] = np.clip(h + .5 - np.abs(d - 9), 0, 1) * .6
    sh = np.array(Image.fromarray((sh * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))) / 255.; al = px[..., 3]; A = al + sh * (1 - al)
    px[..., :3] *= (al / np.maximum(A, 1e-3))[..., None]; px[..., 3] = A * 255
    return Image.fromarray(px.clip(0, 255).astype('uint8')), (W - S, c - P)
DARK, PALE = '#241711', '#efecdf'
def second(im, c, r, lever, to, k=1):
    """one more toggle switch like the one at c, with a shadow of its own. k: how much larger"""
    (x, y), (l, e, n), (X, Y) = c, lever, to; M = n + 12
    m = Image.new('L', (2 * M, 2 * M), 0); d = ImageDraw.Draw(m); d.ellipse((M - r + 2, M - r + 2, M + r - 2, M + r - 2), fill=255); d.rounded_rectangle((M + l + 2, M - n + 2, M + e - 2, M), (e - l) // 2 - 2, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1)); p = im.crop((x - M, y - M, x + M, y + M)); M = round(M * k); m, p = (i.resize((2 * M, 2 * M), Image.LANCZOS) for i in (m, p))
    im.paste('#0c100e', (X - M + 6, Y - M + 9), m.filter(ImageFilter.GaussianBlur(7)).point(lambda v: v * 6 // 10)); im.paste(p, (X - M, Y - M), m)
def thrown(im, c, r, lever, squash, clean, side=None):
    """the toggle switch thrown down, for `off`: a clean piece of the plate over it, then the switch upside down.
    r: of the nut; lever: x from, x to, how far up it goes; clean: how far up and down the clean piece reaches; side: how wide the free metal beside the nut is"""
    x, y = c; (t, b), h = clean, r + 14; v = side or h; g = np.linspace(0, 1, 2 * h)[None, :, None]
    # the free metal on both sides of the nut, one goes over into the other
    left, right = (np.array(im.crop((x0, y - t, x0 + v, y + b)).resize((2 * h, t + b), Image.LANCZOS)).astype(float) for x0 in (x - r - 4 - v, x + r + 4))
    q = feather(Image.fromarray((left * (1 - g) + right * g).astype('uint8')), 6)
    off = im.copy(); off.paste(q, (x - h, y - t), q); l, e, n = lever; M = n + 12
    m = Image.new('L', (2 * M, 2 * M), 0); d = ImageDraw.Draw(m); d.ellipse((M - r + 2, M - r + 2, M + r - 2, M + r - 2), fill=255); d.rounded_rectangle((M + l + 2, M - n + 2, M + e - 2, M), (e - l) // 2 - 2, fill=255)
    p = im.crop((x - M, y - M, x + M, y + M)).transpose(Image.FLIP_TOP_BOTTOM); m = m.filter(ImageFilter.GaussianBlur(1)).transpose(Image.FLIP_TOP_BOTTOM)
    # the lower half a little shorter: it must not reach what is under it
    def f(i):
        z = Image.new(i.mode, i.size); z.paste(i.crop((0, 0, 2 * M, M)), (0, 0)); z.paste(i.crop((0, M, 2 * M, 2 * M)).resize((2 * M, round(M * squash)), Image.LANCZOS), (0, M)); return z
    p, m = f(p), f(m); off.paste('#1a1613', (x - M + 4, y - M + 6), m.filter(ImageFilter.GaussianBlur(6)).point(lambda v: v // 2)); off.paste(p, (x - M, y - M), m)
    box = (x - h, y - t, x + h, y + b); return off.crop(box), (box[0], box[1], 2 * h, t + b)
for k in (sys.argv[2:] or ('desk', 'phone')):
    a = np.array(Image.open(f'{HERE}/src/{k}.jpg').convert('RGB'))
    if k == 'desk':
        KX = 1830.5
        u = 640 / 1066; m, r = 22, 13; cw = 47
        for box, t in (((1780, 0, 1860, 132), 0), ((2540, 790, 2688, 840), 1), ((2540, 985, 2688, 1040), 1)): quiet(a, box)
        # the big knob a little smaller, to leave room for its name
        x0, x1, y0, y1 = 2412, 2594, 112, 300; knob = Image.fromarray(a[y0:288, x0:x1]); g = np.linspace(0, 1, x1 - x0)[None, :, None]
        side = [np.array(Image.fromarray(a[y0:y1, x:x + 6].mean(1, keepdims=True).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float) for x in (x0 - 6, x1)]
        bare = side[0] * (1 - g) + side[1] * g + np.random.default_rng(4).normal(0, 2, (y1 - y0, x1 - x0, 1)); im = Image.fromarray(a)
        bare = Image.fromarray(bare.clip(0, 255).astype('uint8')).convert('RGBA'); bare.putalpha(rounded(bare.size, (7, 7, x1 - x0 - 8, y1 - y0 - 8), 8, 4)); im.paste(bare, (x0, y0), bare); a = np.array(im)
        # no cable between the sections at the top: both sockets are at the bottom right
        for top, low, g in ((0, 66, 0), (66, 210, 92), (210, 352, 92)): plain(a, 1750, 1856, top, low, (240, g))
        # the two devices on the right 130 px narrower. Each band of rows gives them where it has room: between the sections, in the screens, beside the keys
        KNOBS = [(1755, 96)]; SIDE = [(2412, 16), (2574, 18)]
        BANDS = [(0, 352, KNOBS + SIDE), (352, 590, [(1800, 96)] + SIDE), (590, 765, [(1800, 96), (2480, 34)]), (765, 1600, [(1800, 96), (2566, 34)])]
        a = np.concatenate([less(a[t:b], c) for t, b, c in BANDS])
        # the seam between the keys and the knobs: the metal of its left side goes on to the next plate, the light of the desk and of the rim goes over slowly
        s = a[:352].astype(float); col = s[:, 1739:1745].mean(1, keepdims=True); grain = np.random.default_rng(5).normal(0, 2, (352, 16, 1))
        up = np.clip(col[:98] / np.maximum(s[:98, 1762:1790].mean(1, keepdims=True), 1), .7, 1.4); g = np.clip(1 - np.arange(240) / 240, 0, 1)[None, :, None]; s[:98, 1746:1986] *= 1 + (up - 1) * g
        s[:, 1746:1762] = col + grain; a[:352] = s.clip(0, 255).astype('uint8')
        # the groove at the right of the big knob: as clean as beside the keys
        s = a[120:330, 2454:2490].astype(float); ref = a[330:430, 2454:2490].astype(float).mean(0); ref = ref[None] + np.random.default_rng(6).normal(0, 1.5, (210, 36, 1)); t = np.clip(np.minimum(np.arange(36), 35 - np.arange(36)) / 5, 0, 1)[None, :, None] * np.clip(np.minimum(np.arange(210), 209 - np.arange(210)) / 14, 0, 1)[:, None, None]
        a[120:330, 2454:2490] = (s * (1 - t) + ref * t).clip(0, 255).astype('uint8'); im = Image.fromarray(a)
        knob = feather(knob.resize((153, 148), Image.LANCZOS), 9); im.paste(knob, (x0 + 15 - 112, y0), knob)
        board(im, im.copy()); [second(im, (2389, 1103), 33, (-10, 27, 38), (x, 1441), 1.12) for x in (370, 482)]
        sockets(im)
        im = relight(im, [((41, 68, 1275, 1525), 38), ((1301, 70, 2504, 909), 38), ((1301, 935, 2500, 1524), 38)], [2], [(738, 16, 2440, im.width), (823, 16, 2440, im.width), (1015, 17, 2440, im.width), (1431, 16, 0, 70)],
            [(614, 151, 702, 180), (0, 1380, 560, 1510), (1345, 112, 1725, 335), (1780, 112, 2260, 335), (2325, 112, 2465, 565), (2290, 690, im.width, 1480)],
            [((1334, 101, 1736, 347), 28), ((1764, 101, 2271, 347), 28), ((2300, 101, 2476, 578), 24)])
        logo(im, 88, 165, 110, '#ece7d3')
        keys = dict(play=(2328, 302, 121, 119), pause=(2328, 440, 121, 119))
        gen = [(1365 + 118 * (i % 3), 120 + 107 * (i // 3), 104, 98) for i in range(6)]; mod = [(2344, 1154 + 109 * i, 98, 94) for i in range(3)]
        rows = [[(KX + 91.7 * i, y) for i in range(5)] for y in (157, 264.5)]; kr = 31
        off, sw = thrown(im, (2389, 1103), 33, (-10, 27, 38), .9, (47, 46))
        (adv, asw), (pov, psw) = (thrown(im, (x, 1441), 37, (-11, 30, 43), .9, (56, 50), 30) for x in (370, 482)); vol = (2394, 181); cell = (112, 108); save(marks([(0, 0)], [PALE], 62, cell, u), 'desk-knob')
        print('vol', [round(v * u, 1) for v in vol])
    else:
        # taller screens and more room for the names of the knobs: (after this row, so many more, folds). By the lower socket
        # the rows are added to the bare metal above it, not to the screen on its left
        MORE = [(930, 494, 1), (2040, 36, 1), (2210, 36, 0), (2435, 560, 2), (2592, 100, 1), (3165, 460, 2)]; T = 60
        for at, n, f in MORE[::-1]: a = np.concatenate([more(a[:, :880], at, n), more(a[:, 880:], 2528, n, fold=2)], 1) if at == 2592 else more(a, at, n, fold=f)
        a = a[T:, 15:1185]; u = 1 / 3; m, r = 48, 20; cw = 64
        # the screen of the console stands over the board, so that a phone shows the menu and the board at once; the steel plate is below them
        E = lambda y: y - T + sum(n for at, n, f in MORE if y > at)
        # the shadows of the upper knobs that came twice with the added rows
        b = a.transpose(1, 0, 2).copy(); plain(b, 2462, 2512, 70, 1040, (2440, 70)); a = b.transpose(1, 0, 2)
        # its frame stands over the frame of the board, 8 px to the right
        a[2754:3571, 38:1112] = a[2754:3571, 30:1104].copy()
        BANDS = [(0, 76), (2754, 3571), (282, 1622), (76, 282), (1622, 2754), (3571, 4922)]; a, N = order(a, BANDS); D = lambda y: N(E(y)); Q = lambda x, y, w, h: (round(x) - 15, D(y), w, h)
        CABLES = [D(1111), D(1424), D(2580) + 100, D(2860)]
        for y in CABLES: quiet(a, (1030, y - 45, 1170, y + 40))
        im = Image.fromarray((a * 1.1).clip(0, 255).astype('uint8'))
        im = relight(im, [((14, 37, 1137, N(1664)), 62), ((14, N(1690), 1139, 3848), 62), ((12, 3888, 1143, 4858), 62)], [2], [(y, 13, 1100, im.width) for y in CABLES],
            [(0, N(80), 1170, N(281)), (62, N(1782), 866, N(1990)), (62, N(2056), 1048, N(2210)), (62, N(2274), 1048, N(2724)), (78, 3962, 230, 4112), (298, 3962, 812, 4112)] + [(850, y - 100, 1170, y + 130) for y in CABLES],
            [((48, N(1770), 880, N(2003)), 24), ((48, N(2041), 1062, N(2225)), 24), ((50, N(2258), 1062, N(2740)), 24), ((64, 3946, 245, 4128), 24), ((283, 3946, 828, 4128), 24)], 15, 1.8, 0)
        [second(im, (168 - 15, D(2884)), 43, (-19, 18, 84), (x, N(202))) for x in (954, 730)]; logo(im, 112, N(171), 132, '#1f1d1a', '#d8d2c6'); (adv, asw), (pov, psw) = (thrown(im, (x, N(202)), 43, (-19, 18, 84), .5, (92, 54), 32) for x in (954, 730))
        keys = dict(play=Q(82, 1367, 155, 173), pause=Q(264, 1367, 157, 173))
        gen = [Q(94 + 163.6 * i, 1633, 130, 133) for i in range(6)]; mod = [Q(335.5 + 170.6 * i, 2807, 127, 131) for i in range(3)]
        rows = [[(174 + 197.5 * i - 15, D(y)) for i in range(5)] for y in (1919.5, 2116.5)]; kr = 60
        off, sw = thrown(im, (168 - 15, D(2884)), 43, (-19, 18, 84), .75, (92, 72), 32)
    L = lambda q: [round(v * u, 1) for v in q]
    for q in [*keys.values()] + gen + mod: im.paste(glass(im, q, m, r, 0, q is keys['play']), (q[0] - m, q[1] - m))
    def lit(q):
        """the key that is on. Around it there is only light, no metal: a picture of the metal would show its edge when it lies a part of a px aside"""
        g = glass(im, q, m, r, 1); W, H = g.size; key = rounded((W, H), (m, m, m + q[2] - 1, m + q[3] - 1), r, .6); halo = np.array(rounded((W, H), (m, m, m + q[2], m + q[3]), r).filter(ImageFilter.GaussianBlur(m * .36))) / 255.
        yy, xx = np.mgrid[:H, :W] + .5; halo *= np.clip(np.minimum.reduce([xx, yy, W - xx, H - yy]) / m * 1.3, 0, 1); k = np.array(key) / 255.; A = np.maximum(k, halo * .7); c = np.array(g).astype(float)
        c = np.where((k > .02)[..., None], c, np.array([255., 128, 50])); return Image.fromarray(np.dstack([c, A * 255]).clip(0, 255).astype('uint8'), 'RGBA')
    print(k, 'size', L(im.size), 'keys', {n: L(q) for n, q in keys.items()}, 'genres', L(gen[0]), L(gen[5]), 'modes', L(mod[0]), L(mod[2]), 'switch', L(sw), 'eval', L(asw), 'side', L(psw))
    # the cables outside the picture, on one sheet that is larger than it: up to TOP above it, EAST to the right of it, WEST to the left
    TOP, EAST, WEST, x0, K = (1100, 1100, 1100, 0, .7) if k == 'desk' else (0, 840, 0, 1100, .42); sheet = Image.new('RGBA', (WEST + im.width - x0 + EAST, im.height + TOP))
    for c, h, way, bend in ((738, 15, '', 110), (823, 15, '', 160), (1015, 14, '', 190), (738, 15, 'left', 130)) if k == 'desk' else [(y, 11, '', b) for y, b in zip(CABLES, (40, 60, 50, 30))]:
        t, (x, y) = tail(im.transpose(Image.ROTATE_270) if way == 'up' else im, (c, h), (TOP if way == 'up' else EAST) - 2, bend)
        if way == 'up': t = t.transpose(Image.ROTATE_90); x, y = c - 90 + WEST, 0
        elif way == 'left': t = t.transpose(Image.FLIP_LEFT_RIGHT); x, y = 2, y + 693 + TOP
        else: x, y = x - x0 + WEST, y + TOP
        sheet.alpha_composite(t.crop((0, 0, min(t.width, sheet.width - x), t.height)), (x, y))
    save(sheet.resize((round(sheet.width * K), round(sheet.height * K)), Image.LANCZOS), f'{k}-cables'); print('cables', [round(v * u, 1) for v in (x0 - WEST, -TOP, *sheet.size)])
    for n, q in keys.items(): save(lit(q), f'{k}-down-{n}')
    save(column([lit(q) for q in gen]), f'{k}-genres'); save(column([lit(q) for q in mod]), f'{k}-modes'); save(feather(off, 4), f'{k}-off'); save(feather(adv, 4), f'{k}-eval'); save(feather(pov, 4), f'{k}-side')
    for row, n, cols in zip(rows, ('beat', 'fx'), ([DARK] + [PALE] * 4, [DARK] * 5)):
        st = (row[4][0] - row[0][0]) / 4; save(marks([(x - row[0][0] - st * i, 0) for i, (x, y) in enumerate(row)], cols, kr, (cw, 60), u), f'{k}-{n}'); print(n, 'first', L(row[0]), 'step', round(st * u, 2))
    if k == 'desk':
        W, H = round(im.width * u), round(im.height * u); s = np.array(im.resize((W, H), Image.LANCZOS))
        # the desk goes on around: its colour at the edges, and a grain of the same strength
        s[24:-24, 24:-24] = np.concatenate([s[:10].reshape(-1, 3), s[-10:].reshape(-1, 3)]).mean(0); s = np.pad(s, ((H // 2, H // 2), (W // 2, W // 2), (0, 0)), 'edge'); b = Image.fromarray(s).filter(ImageFilter.GaussianBlur(70)); rnd = np.random.default_rng(3)
        g = Image.fromarray(rnd.normal(128, 40, s.shape[:2]).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1)); g = (np.array(g).astype(float) - 128)[..., None] * .28
        save(Image.fromarray((np.array(b) + g).clip(0, 255).astype('uint8')), 'desk-wide', 88); save(feather(im, 14), 'desk-case', 90); print('wide', s.shape)
    else: save(im, 'phone-case', 90)
# the grain of the matte film over the board: a small tile, the same at its edges
import random; random.seed(3); N = 192
a = Image.new('L', (N, N)); a.putdata([random.randrange(256) for _ in range(N * N)])
t = Image.new('L', (N * 3, N * 3)); [t.paste(a, (x * N, y * N)) for x in range(3) for y in range(3)]
a = t.filter(ImageFilter.GaussianBlur(.6)).crop((N, N, 2 * N, 2 * N)); im = Image.new('LA', (N, N))
im.putdata([(255 if v > 128 else 0, min(15, abs(v - 128) // 4)) for v in a.tobytes()]); im.save(f'{out}/matte.png', optimize=True)
