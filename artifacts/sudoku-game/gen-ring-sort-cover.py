import zlib, struct

W, H = 300, 336
px = bytearray(W * H * 3)

def setp(x, y, r, g, b):
    if 0 <= x < W and 0 <= y < H:
        i = (y * W + x) * 3
        px[i:i+3] = bytes((r, g, b))

def lerp(a, b, t):
    return a + (b - a) * t

# background: deep indigo -> violet gradient
for y in range(H):
    t = y / H
    r = int(lerp(20, 46, t)); g = int(lerp(16, 24, t)); b = int(lerp(56, 84, t))
    for x in range(W):
        setp(x, y, r, g, b)

# subtle dots
for gy in range(40, H, 40):
    for gx in range(30, W, 30):
        setp(gx, gy, 70, 50, 120)

COLORS = {
    "red": (244, 63, 94), "blue": (56, 189, 248), "green": (52, 211, 153),
    "yellow": (251, 191, 36), "purple": (167, 139, 250), "orange": (251, 146, 60),
}

def ring(cx, cy, rad, color):
    # outer circle
    for yy in range(cy - rad, cy + rad + 1):
        for xx in range(cx - rad, cx + rad + 1):
            d2 = (xx - cx) ** 2 + (yy - cy) ** 2
            if d2 <= rad * rad and d2 >= (rad * 0.62) ** 2:
                # top-left highlight
                if (xx - cx) < -rad * 0.25 and (yy - cy) < -rad * 0.25:
                    setp(xx, yy, min(255, color[0] + 60), min(255, color[1] + 60), min(255, color[2] + 60))
                else:
                    setp(xx, yy, *color)
    # hole
    hr = int(rad * 0.55)
    for yy in range(cy - hr, cy + hr + 1):
        for xx in range(cx - hr, cx + hr + 1):
            if (xx - cx) ** 2 + (yy - cy) ** 2 <= hr * hr:
                setp(xx, yy, 18, 14, 40)

def peg(cx, rings, top=70, spacing=46):
    # rod
    for y in range(top - 14, top + spacing * (len(rings) - 1) + 26):
        for dx in (-1, 0, 1):
            setp(cx + dx, y, 148, 140, 190)
    # base
    for y in range(top + spacing * (len(rings) - 1) + 24, top + spacing * (len(rings) - 1) + 30):
        for xx in range(cx - 16, cx + 17):
            setp(xx, y, 120, 110, 170)
    for i, cname in enumerate(rings):
        ring(cx, top + i * spacing, 17, COLORS[cname])

# three pegs with mixed rings
peg(70, ["red", "blue", "red", "blue"])
peg(150, ["green", "yellow", "purple", "green"])
peg(230, ["orange", "purple", "orange", "yellow"])

# sparkles
for (sx, sy, s) in [(45, 45, 3), (255, 60, 4), (140, 300, 3), (270, 290, 2)]:
    for yy in range(sy - s, sy + s + 1):
        for xx in range(sx - s, sx + s + 1):
            if abs(xx - sx) + abs(yy - sy) <= s:
                setp(xx, yy, 221, 214, 254)

# text
FONT = {
 'R': ["11110","10001","10001","11110","10100","10010","10001"],
 'I': ["11111","00100","00100","00100","00100","00100","11111"],
 'N': ["10001","11001","10101","10011","10001","10001","10001"],
 'G': ["01110","10001","10000","10111","10001","10001","01111"],
 'S': ["01111","10000","10000","01110","00001","00001","11110"],
 'O': ["01110","10001","10001","10001","10001","10001","01110"],
 'T': ["11111","00100","00100","00100","00100","00100","00100"],
 ' ': ["00000"]*7,
}
def draw_text(text, x0, y0, scale, color):
    x = x0
    for ch in text:
        glyph = FONT.get(ch, FONT[' '])
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == '1':
                    for sy in range(scale):
                        for sx in range(scale):
                            setp(x + gx * scale + sx, y0 + gy * scale + sy, *color)
        x += 6 * scale

draw_text("RING", 62, 288, 4, (237, 233, 254))
draw_text("SORT", 62, 312, 4, (196, 181, 253))

raw = b""
for y in range(H):
    raw += b"\x00" + bytes(px[y * W * 3:(y + 1) * W * 3])
def chunk(t, d):
    c = t + d
    return struct.pack(">I", len(d)) + c + struct.pack(">I", zlib.crc32(c))
png = b"\x89PNG\r\n\x1a\n"
png += chunk(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0))
png += chunk(b"IDAT", zlib.compress(raw, 9))
png += chunk(b"IEND", b"")
open("/mnt/d/Project/Cross-Platform-Game/artifacts/sudoku-game/public/images/ring_sort.png", "wb").write(png)
print("wrote", W, H)
