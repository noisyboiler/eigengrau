# Iteration 53 — Round 353: Distraction scenes + full-moon shimmer
- Distraction scenes come straight from the website's distraction.js (bundled); the WebView's distractionStore.mix is fed by a "mix" message from the app (engine.mix, 0-100, 50 = 100%). lean = (v - 50) / 50; eased with a 1.5 s time constant (~4 s to settle).
- Shimmer: tools/sound/shimmer.py -> assets/sound/shimmer.m4a (site level, play at volume 1). engine.setShimmer(on). Gate in index.tsx mirrors the website's useFullMoonShimmer condition (hum && !silent && !morningSide && full moon) with here === "night".
- Rebuild visuals: mkdir /tmp/rec /tmp/bundler; yarn add esbuild in /tmp/bundler; cp tools/visual/{visual.js,tripHopShim.js,css.txt} /tmp/rec; ./build.sh visual.js visual.bundle.js && node gen.js
