# Round 354: Eigengrau's "circle with sun" logo as favicon and home-screen icons.
# The orbit (ellipse fitted to the chosen logo) and sun are redrawn crisply per size so they read at 16 px;
# large sizes keep the logo's dotted back half, tiny sizes use a solid thicker orbit and a bigger sun.
import math, os, shutil
from PIL import Image, ImageDraw, ImageFilter

SRC = "/app/scripts/assets/eigengrau-logo.jpg"
PUB = "/app/frontend/public"
BG = (22, 23, 27)
GOLD = (236, 220, 180)
CX, CY, A, B, TH = 506.6, 511.4, 280.7, 145.1, math.radians(-22.2)   # fitted from the logo (1024 px)
SUN = (676, 580, 35)
CROP = 660   # square around the orbit that each icon shows


def pt(t):
    x, y = A * math.cos(t), B * math.sin(t)
    return CX + x * math.cos(TH) - y * math.sin(TH), CY + x * math.sin(TH) + y * math.cos(TH)


def mark(size):
    ss = 8
    W = size * ss
    k = W / CROP
    ox, oy = CX - CROP / 2, CY - CROP / 2
    tiny = size <= 48
    img = Image.new("RGB", (W, W), BG)
    lay = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    sw = max(1.2 * ss, W / (34 if tiny else 210))
    sun_t = math.atan2(*reversed(_inv(SUN[0], SUN[1])))
    n = 720
    for i in range(n):
        t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        # the half nearest the sun is the bright, solid front of the orbit
        front = math.cos(((t0 - sun_t + math.pi) % (2 * math.pi)) - math.pi) > -0.15
        if not tiny and not front and i % 6 > 1:
            continue
        a = 235 if front else (150 if tiny else 120)
        (x0, y0), (x1, y1) = pt(t0), pt(t1)
        d.line([((x0 - ox) * k, (y0 - oy) * k), ((x1 - ox) * k, (y1 - oy) * k)], fill=GOLD + (a,), width=int(sw))
    img.paste(lay, (0, 0), lay)
    sx, sy = (SUN[0] - ox) * k, (SUN[1] - oy) * k
    r = SUN[2] * k * (1.9 if size <= 16 else 1.6 if tiny else 1.15)
    glow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([sx - r * 2.3, sy - r * 2.3, sx + r * 2.3, sy + r * 2.3], fill=(255, 230, 170, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(r * 0.9))
    img.paste(glow, (0, 0), glow)
    ImageDraw.Draw(img).ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 240, 214))
    return img.resize((size, size), Image.LANCZOS)


def _inv(x, y):
    # point -> ellipse angle (for placing the bright front half around the sun)
    dx, dy = x - CX, y - CY
    u = dx * math.cos(-TH) - dy * math.sin(-TH)
    v = dx * math.sin(-TH) + dy * math.cos(-TH)
    return u / A, v / B


if __name__ == "__main__":
    for name, s in [("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180), ("icon-48.png", 48)]:
        mark(s).save(os.path.join(PUB, name))
    # each size inside the .ico is drawn on its own, so 16 px gets the bolder version
    mark(48).save(os.path.join(PUB, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[mark(16), mark(32)])
    shutil.copy(SRC, os.path.join(PUB, "eigengrau-logo.jpg"))
    mark(1024).save(os.path.join(PUB, "eigengrau-logo-mark.png"))
    print("icons written")
