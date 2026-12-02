# Eigengrau app: visuals and sound from the website

The app reuses the website's own art instead of re-drawing it:

- `visual.js` bundles the website's canvas modes (`/app/frontend/src/effects.js` and friends) with esbuild.
  `gen.js` writes the bundle into `src/visual/visualHtml.ts`, which the app shows in a WebView behind the controls.
- `harness.js` + `record.py` play each mode's site-made sound (the website's Web Audio code) in headless Chromium and
  record it; `post.py` turns each recording into a seamless 120 s loop (`assets/sound/*.m4a`) and writes the
  bang/jolt timeline (`src/audio/events.json`) so the visuals flash with the sound. `drip.py` renders the drip drops.

Rebuild after the website's modes or sounds change:
  cd /tmp/bundler && yarn add esbuild   # once
  pip install playwright imageio-ffmpeg && python3 -m playwright install --with-deps chromium   # once
  ./build.sh visual.js visual.bundle.js && node gen.js
  ./build.sh harness.js harness.bundle.js && python3 -m http.server 8765 &   (serve this folder, with sounds/ and eyelid/ linked from frontend/public)
  python3 record.py '[["eigengrau",6,132], ...]' 5 && python3 post.py && cp events.json ../../src/audio/events.json
(Paths inside the scripts point at /tmp/rec and /app; adjust if run elsewhere.)
