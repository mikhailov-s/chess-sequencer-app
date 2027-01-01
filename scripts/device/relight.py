"""The light on the picture of the devices and the shadows on the desk, for compose.py"""
import numpy as np
from PIL import Image, ImageFilter
DESK = (38, 33, 31)  # the same colour is under the picture on phones, device.css
def edge(shape, box, r):
    """how far every dot is from the edge of a rounded box (less than 0 inside), and which way is out of it there"""
    H, W = shape; x0, y0, x1, y1 = box; yy, xx = np.mgrid[:H, :W].astype('float32') + .5; px, py = xx - (x0 + x1) / 2, yy - (y0 + y1) / 2
    u, v = np.abs(px) - ((x1 - x0) / 2 - r), np.abs(py) - ((y1 - y0) / 2 - r); U, V = np.maximum(u, 0), np.maximum(v, 0); n = np.hypot(U, V); side = v > u
    return n + np.minimum(np.maximum(u, v), 0) - r, np.where(n > 0, U / np.maximum(n, 1e-6), ~side) * np.sign(px), np.where(n > 0, V / np.maximum(n, 1e-6), side) * np.sign(py)
def blur(a, s):
    n = int(3 * s + .5); t = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)).astype('float32'); t /= t.sum()
    for ax in (0, 1):
        p = np.pad(a.astype('float32'), [(n, n) if i == ax else (0, 0) for i in (0, 1)], 'edge'); L = a.shape[ax]; a = sum(w * (p[i:i + L] if ax == 0 else p[:, i:i + L]) for i, w in enumerate(t))
    return a
def relight(im, cases, dark, cords, keep, plates, wall=13, k=1, slope=.14):
    """one light for all three cases, from the upper left: soft shadows on the desk, no black lines around the sections, no light rim on the sides that look away.
    cases: box and radius of each; dark: which of them is black; cords: y, half of the width, from x, to x; keep: boxes that are left as they are;
    plates: box and radius of the sections; wall: how thick the cases look, in px"""
    a = np.array(im).astype('float32'); S = a.shape[:2]; E = [edge(S, b, r) for b, r in cases]; d = np.minimum.reduce([e[0] for e in E]); body = np.clip(.5 - d, 0, 1)
    # the desk
    yy, xx = np.mgrid[:S[0], :S[1]]; rnd = np.random.default_rng(8)
    far = np.roll(body, (round(13 * k), round(8 * k)), (0, 1)); far = np.maximum(far, np.roll(body, (round(11 * k) + wall, round(15 * k)), (0, 1))); near = np.roll(body, (round(4 * k), round(2 * k)), (0, 1))
    light = (1 - .7 * blur(far, 15 * k)) * (1 - .6 * blur(near, 4 * k)) * (1 - slope * xx / S[1])
    cord = np.zeros(S, 'float32')
    for y, h, x0, x1 in cords: cord[y - h:y + h + 1, x0:x1] = 1
    light *= 1 - .45 * blur(np.roll(cord, round(9 * k), 0), 6 * k) * (1 - cord)
    grain = blur(rnd.normal(0, 1, S), 1.5) ; spots = blur(rnd.normal(0, 1, S), 14); grain = grain / grain.std() * 1.6 + spots / spots.std() * .4
    desk = np.array(DESK) * light[..., None] + (grain * (.45 + .55 * light))[..., None]; out = (1 - body) * (1 - blur(cord, .6)); 
    a = a * (1 - out[..., None]) + desk * out[..., None]
    # thin black lines in the metal: the grooves of the sections and the edges of the screens
    g = Image.fromarray(a.max(2).clip(0, 255).astype('uint8')); w = 2 * round(5 * k) + 1; close = np.array(g.filter(ImageFilter.MaxFilter(w)).filter(ImageFilter.MinFilter(w))).astype('float32')
    free = np.ones(S, 'float32')
    for x0, y0, x1, y1 in keep: free[y0:y1, x0:x1] = 0
    hat = np.clip(close - a.max(2), 0, 90) * (d < -6) * blur(free, 2); metal = np.stack([blur(a[..., j], 9 * k) for j in range(3)], 2); metal /= np.maximum(metal.max(2, keepdims=True), 1)
    a += metal * (hat * .5)[..., None]
    # thin light lines: matt paint has no bright reflexes, so they come close to the colour beside them
    v = a.max(2); g = Image.fromarray(v.clip(0, 255).astype('uint8')); w = 2 * round(6 * k) + 1; around = blur(np.array(g.filter(ImageFilter.MinFilter(w)).filter(ImageFilter.MaxFilter(w))).astype('float32'), 2 * k)
    rim = np.maximum(blur(free, 2), np.clip((d + 20 * k) / (4 * k), 0, 1)) * body * (1 - blur(cord, 2)); line = np.maximum(v - around - 7, 0) * rim
    a *= (1 - line * .85 / np.maximum(v, 1))[..., None]
    # the rim of the black case
    for i in dark:
        e, nx, ny = E[i]; w = np.clip((nx * .8 + ny) * 1.2, 0, 1) * np.clip(1 - np.abs(e + 2 * k) / (7 * k), 0, 1) ** .5 * (1 - cord); a -= (np.maximum(a - 44, 0) * .72) * w[..., None]
    a = deep(a, E, cases, plates, wall, k, cord)
    return Image.fromarray(a.clip(0, 255).astype('uint8'))
def deep(a, E, cases, plates, h, k, cord):
    """the thickness of the cases: a chamfer along the edge, a wall under the lower edge, sections that lie deeper"""
    S = a.shape[:2]; free = (1 - cord)
    for (e, nx, ny), (b, r) in zip(E, cases):
        toward = -(nx * .55 + ny * .85); w = 9 * k; inside = (e < 0)
        # the chamfer: flat, with a soft line where it meets the face
        face = np.clip((w + e) / (5 * k) + .5, 0, 1) * inside * free; a *= (1 + toward * .34 * face)[..., None]; a += (np.maximum(toward, 0) * 4 * face)[..., None]
        a += (np.exp(-((-e - w) / (1.3 * k)) ** 2) * np.clip(toward, -.35, 1) * 5 * inside * free)[..., None]
        # the face is a little lighter at the upper left
        x0, y0, x1, y1 = b; yy, xx = np.mgrid[:S[0], :S[1]]; a *= (1 + inside * (.09 - .2 * ((xx - x0) / (x1 - x0) * .45 + (yy - y0) / (y1 - y0) * .55)))[..., None]
        # the wall below
        m = np.clip(.5 - e, 0, 1); low = np.zeros(S, 'float32')
        for i in range(1, h + 1): low = np.maximum(low, np.roll(m, i, 0))
        wall = low * (1 - m) * free; col = a[int((y0 + y1) / 2), int(x0 + 20 * k)].copy(); fall = np.clip(e / h, 0, 1); shade = .6 - .3 * fall + .08 * np.exp(-((e - h + 1.5) / 1.2) ** 2)
        a = a * (1 - wall[..., None]) + col * shade[..., None] * wall[..., None]
    for b, r in plates:
        e, nx, ny = edge(S, b, r); inside = np.clip(.5 - e, 0, 1); toward = nx * .55 + ny * .85; near = np.exp(np.minimum(e, 0) / (13 * k)) * inside
        a *= (1 - near * np.clip(-toward, 0, 1) * .42 - inside * .05)[..., None]; a += (near * np.clip(toward, 0, 1) * 5)[..., None]
    return a
