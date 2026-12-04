import subprocess, sys, numpy as np, imageio_ffmpeg
from PIL import Image
# usage: app_preview_check.py file.mp4 w h  -> brightness per second, flash count, contact sheet
f, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
sw, sh = w // 8, h // 8
raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-nostdin", "-loglevel", "error", "-i", f, "-vf", f"scale={sw}:{sh}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, sh, sw).astype(float)
m = fr.mean((1, 2))
print("frames", len(fr), "mean brightness per second", [round(m[i]) for i in range(0, len(m), 30)])
# flash = a rise and fall of >= 20 brightness (about 10%) within a second; count per any 1 s window
d = np.diff(m)
print("largest frame-to-frame change", round(float(np.abs(d).max()), 2))
ext, last, sign = [], m[0], 0
for i, v in enumerate(m):
    if sign >= 0 and v < last - 20: ext.append(i); sign, last = -1, v
    elif sign <= 0 and v > last + 20: ext.append(i); sign, last = 1, v
    elif (sign >= 0 and v > last) or (sign < 0 and v < last): last = v
print("big swings", len(ext), "max in any second", max([sum(1 for e in ext if s <= e < s + 30) for s in range(len(m))] or [0]) // 2)
sheet_frames = [int(x * (len(fr) - 1)) for x in (0, .2, .32, .38, .45, .6, .8, 1)]
thumbs = [Image.fromarray(fr[i].astype(np.uint8)) for i in sheet_frames]
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-nostdin", "-loglevel", "error", "-i", f, "-vf", "select='" + "+".join(f"eq(n\\,{i})" for i in sheet_frames) + f"',scale={w//4}:{h//4},tile=8x1", "-frames:v", "1", f"/app/scripts/out/sheet_{w}.png"])
print("sheet", f"/app/scripts/out/sheet_{w}.png")
