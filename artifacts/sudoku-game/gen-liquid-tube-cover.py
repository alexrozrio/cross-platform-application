import zlib, struct

W, H = 300, 336
px = bytearray(W * H * 3)

def setp(x, y, r, g, b):
    if 0 <= x < W and 0 <= y < H:
        i = (y * W + x) * 3
        px[i:i+3] = bytes((r, g, b))

def lerp(a, b, t):
    return a + (b - a) * t

# background: deep navy -> cyan gradient
for y in range(H):
    t = y / H
    r = int(lerp(8, 14, t)); g = int(lerp(30, 80, t)); b = int(lerp(60, 140, t))
    for x in range(W):
        setp(x, y, r, g, b)

# subtle grid dots
for gy in range(40, H, 40):
    for gx in range(30, W, 30):
        setp(gx, gy, 30, 90, 140)

def tube(cx, top, w, h, segments, cap=10):
    # segments: list of (color, fraction) bottom->top
    # rounded tube body
    for y in range(top, top + h):
        for x in range(cx - w // 2, cx + w // 2):
            # rounded corners
            dy = min(y - top, top + h - 1 - y)
            if dy < cap:
                dx_in = cap - (cap * cap - dy * dy) ** 0.5 if dy < cap else 0
                if abs(x - cx) > w // 2 - dx_in - 1:
                    continue
            setp(x, y, 220, 240, 250)
    # liquid
    total = sum(f for _, f in segments)
    y = top + h - 4
    for color, frac in reversed(segments):  # draw top->bottom? we fill bottom-up
        pass
    # fill bottom-up
    yy = top + h - 5
    for cname, frac in segments:
        color = COLORS[cname]
        height = int(h * 0.8 * frac / total)
        for ly in range(yy - height + 1, yy + 1):
            for x in range(cx - w // 2 + 2, cx + w // 2 - 1):
                setp(x, ly, *color)
        yy -= height
    # highlight stripe
    for y in range(top + 4, top + h - 4):
        setp(cx - w // 2 + 3, y, 200, 230, 245)

COLORS = {
    "red": (244, 63, 94), "blue": (56, 189, 248), "green": (52, 211, 153),
    "yellow": (251, 191, 36), "purple": (167, 139, 250), "orange": (251, 146, 60),
}

# arrangement: three tubes
tube(80, 60, 44, 190, [("red", 0.5), ("blue", 0.5)])
tube(150, 40, 44, 210, [("green", 0.4), ("yellow", 0.3), ("purple", 0.3)])
tube(220, 70, 44, 180, [("orange", 0.6), ("blue", 0.4)])

# bubbles
for (bx, by, br, col) in [(60, 300, 4, (125, 211, 252)), (240, 40, 5, (103, 232, 249)), (150, 290, 3, (165, 243, 252))]:
    for yy in range(by - br, by + br):
        for xx in range(bx - br, bx + br):
            if (xx - bx) ** 2 + (yy - by) ** 2 <= br * br:
                setp(xx, yy, *col)

# text via tiny 5x7 font
FONT = {
 'L': ["10000","10000","10000","10000","10000","10000","11111"],
 'I': ["11111","00100","00100","00100","00100","00100","11111"],
 'Q': ["01110","10001","10001","10110","10110","10001","01111"],
 'U': ["10001","10001","10001","10001","10001","10001","01110"],
 'D': ["11110","10001","10001","10001","10001","10001","11110"],
 'T': ["11111","00100","00100","00100","00100","00100","00100"],
 'B': ["11110","10001","10001","11110","10001","10001","11110"],
 'E': ["11111","10000","10000","11110","10000","10000","11111"],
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

draw_text("LIQUID", 52, 268, 4, (224, 254, 255))
draw_text("TUBE", 95, 296, 4, (165, 243, 252))

# write PNG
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
open("/mnt/d/Project/Cross-Platform-Game/artifacts/sudoku-game/public/images/liquid_tube.png", "wb").write(png)
print("wrote", W, H)
