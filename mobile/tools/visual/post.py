import json, os, subprocess, sys, math
import numpy as np
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
RAW = "/tmp/rec/raw"
OUT = "/app/mobile/assets/sound"
os.makedirs(OUT, exist_ok=True)
SR = 32000
LOOP, XF, OFF = 120.0, 6.0, 2.0
ONESHOT = {"lullaby": (0.0, 61.0), "dawn": (0.0, 10.5)}


def decode(path):
    p = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def encode(x, name, kbps=48):
    x = np.clip(x, -1, 1).astype(np.float32)
    subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", f"{kbps}k",
                    "-movflags", "+faststart", f"{OUT}/{name}.m4a"], input=x.tobytes(), check=True)


def make_loop(x):
    o, L, C = int(OFF * SR), int(LOOP * SR), int(XF * SR)
    seg = x[o:o + L + C]
    if len(seg) < L + C:
        L = len(seg) - C
    out = seg[:L].copy()
    ramp = np.linspace(0, 1, C, dtype=np.float32)
    out[:C] = seg[:C] * np.sqrt(ramp) + seg[L:L + C] * np.sqrt(1 - ramp)
    return out


events = {}
names = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(RAW) if f.endswith(".webm"))
for name in names:
    x = decode(f"{RAW}/{name}.webm")
    if name in ONESHOT:
        a, b = ONESHOT[name]
        y = x[int(a * SR):int(b * SR)]
    else:
        y = make_loop(x)
        ev = json.load(open(f"{RAW}/{name}.json")) if os.path.exists(f"{RAW}/{name}.json") else []
        mapped = []
        for e in ev:
            t = e["t"] - OFF
            if 0 <= t < LOOP:
                mapped.append({**e, "t": round(t, 2)})
            elif LOOP <= t < LOOP + XF:
                mapped.append({**e, "t": round(t - LOOP, 2)})
        if mapped:
            events[name] = sorted(mapped, key=lambda e: e["t"])
    pk = float(np.abs(y).max())
    if pk > 0.97:
        y = y * (0.97 / pk)
    encode(y, name)
    print(name, f"{len(y) / SR:.1f}s", f"peak {20 * math.log10(max(1e-9, float(np.abs(y).max()))):.1f}dB", flush=True)

ev_path = "/tmp/rec/events.json"
old = json.load(open(ev_path)) if os.path.exists(ev_path) else {}
old.update(events)
json.dump(old, open(ev_path, "w"))
print("events", {k: len(v) for k, v in old.items()})
