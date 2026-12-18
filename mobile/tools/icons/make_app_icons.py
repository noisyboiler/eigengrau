# Round 354: the "circle with sun" logo as the app icon (iPhone/iPad), the Android adaptive icon and the splash.
# Same orbit geometry and colours as the website's /app/scripts/make_icons.py (ellipse fitted to the chosen logo,
# /app/frontend/public/eigengrau-logo.jpg). For the app icon the orbit is drawn a little heavier and the sun a little
# bigger than the 1024 px website mark, so the circle and sun still read at Settings/Spotlight sizes (29-40 pt).
# Everything is opaque on the eigengrau dark grey (22, 23, 27) = #16171B.
#   python3 tools/icons/make_app_icons.py
import math, os
from PIL import Image, ImageDraw, ImageFilter

OUT = "/app/mobile/assets/images"
BG = (22, 23, 27)
GOLD = (236, 220, 180)
CX, CY, A, B, TH = 506.6, 511.4, 280.7, 145.1, math.radians(-22.2)   # fitted from the logo (1024 px)
SUN = (676, 580, 35)


def pt(t):
    x, y = A * math.cos(t), B * math.sin(t)
    return CX + x * math.cos(TH) - y * math.sin(TH), CY + x * math.sin(TH) + y * math.cos(TH)


def inv(x, y):
    dx, dy = x - CX, y - CY
    u = dx * math.cos(-TH) - dy * math.sin(-TH)
    v = dx * math.sin(-TH) + dy * math.cos(-TH)
    return u / A, v / B


def mark(size, crop, stroke, sun_k, back_alpha=150):
    """crop: square (logo px) around the orbit; stroke: line width as a fraction of the image; sun_k: sun size factor."""
    ss = 4
    W = size * ss
    k = W / crop
    ox, oy = CX - crop / 2, CY - crop / 2
    img = Image.new("RGB", (W, W), BG)
    lay = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    sw = int(W * stroke)
    sun_t = math.atan2(*reversed(inv(SUN[0], SUN[1])))
    # the half nearest the sun is the bright, solid front of the orbit; the back half stays dotted, as in the logo.
    # The line is stamped as round dots along the ellipse, so the heavier line stays smooth.
    n, h = 6000, sw / 2
    for i in range(n):
        t = 2 * math.pi * i / n
        front = math.cos(((t - sun_t + math.pi) % (2 * math.pi)) - math.pi) > -0.15
        if not front and (i * 110 // n) % 2:
            continue
        x, y = pt(t)
        x, y = (x - ox) * k, (y - oy) * k
        d.ellipse([x - h, y - h, x + h, y + h], fill=GOLD + (240 if front else back_alpha,))
    img.paste(lay, (0, 0), lay)
    sx, sy = (SUN[0] - ox) * k, (SUN[1] - oy) * k
    r = SUN[2] * k * sun_k
    glow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([sx - r * 2.3, sy - r * 2.3, sx + r * 2.3, sy + r * 2.3], fill=(255, 230, 170, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(r * 0.9))
    img.paste(glow, (0, 0), glow)
    ImageDraw.Draw(img).ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 240, 214))
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    # iPhone/iPad icon: the website's 660 px framing (iOS rounds the corners; the orbit stays clear of them)
    icon = mark(1024, 700, 1 / 64, 1.4, 190)
    icon.save(os.path.join(OUT, "icon.png"))
    # Android adaptive foreground: launchers crop to a circle (or squircle) of about 61% of the layer, so the orbit
    # and the sun's glow are framed inside that safe zone; the background layer is the same grey (app.json)
    mark(1024, 1060, 1 / 96, 1.4, 190).save(os.path.join(OUT, "adaptive-icon.png"))
    # splash: the logo centred on the same grey (app.json backgroundColor #16171B, imageWidth 200)
    mark(1024, 760, 1 / 110, 1.2, 170).save(os.path.join(OUT, "splash-image.png"))
    # web preview favicon
    mark(48, 700, 1 / 24, 1.7, 200).save(os.path.join(OUT, "favicon.png"))
    # small-size proofs (not shipped): how the icon reads at 180, 120, 80, 58 and 40 px
    proof = Image.new("RGB", (180 + 120 + 80 + 58 + 40 + 60, 180), (60, 60, 60))
    x = 0
    for s in (180, 120, 80, 58, 40):
        proof.paste(icon.resize((s, s), Image.LANCZOS), (x, 0))
        x += s + 12
    proof.save("/tmp/icon_proof.png")
    print("app icons written")
