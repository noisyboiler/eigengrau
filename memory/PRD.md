# Closed Eyes Visualiser – PRD

## Original problem
"create a web ap that visualises what people see when they close their eyes. create a button to change the effect. full screen."

## User choices
Frontend-only, 5 effects, button + spacebar to change, full-screen toggle, no sound, no auto-cycle.

## Architecture
React only (no backend). Canvas 2D effects in `src/effects.js`, render loop hook `src/useCanvasEffect.js`, UI in `src/Visualiser.js`.

## Implemented (2026-09)
- Full-viewport canvas with 5 effects: Eigengrau, Phosphenes, Kaleidoscope, Pressure Tunnel, Afterglow & Floaters
- "Change effect" button + Space key; fullscreen button + F key
- HUD auto-hides after 3s idle; vignette + grain overlays; fade transition between effects
- Tested: 100% frontend pass (iteration_1)

## Round 2 (2026-11)
- Removed Pressure Tunnel; 5 effects now
- "Blood vessels" are shown as fuzzy yellow fish with big mouths: a faint overlay on every effect, plus a dedicated Fluffy Fish effect
- All effects slowed (global time scale 0.4)
- Squeeze (eyes shut hard): hold S, hold click on the canvas, or the squeeze button → brighter, faster, more sparks and saturation, tighter vignette, warm yellow wash

## Round 3 (2026-11)
- Interactive fish: follow or flee the mouse/finger (fish-mode-toggle), frame-rate independent
- Ambient hum (Web Audio), off by default; pitch and filter deepen while squeezing
- Speed slider 0.1×–2.5×
- Sleep timer (1/5/15/30/60 min) → 12s fade to black; button shows "Wake" to reset
- Visibility fix: brightened Eigengrau, Kaleidoscope and the fish overlay
- Touch: canvas tap guides fish; squeeze on touch via the button only

## Round 4 (2026-11)
- Bedtime mode (one tap): hides all controls, speed 0.1×, dims 50%, turns breathing on, starts the saved sleep timer (default 30 min). Exit with double-tap or Esc; tapping the black sleep screen wakes and exits
- Breathing guide: 10s cycle (4s in / 6s out); canvas brightness and saturation swell and fade; faint "breathe in / out" cue
- Remember settings (localStorage `closed-eyes-settings`): effect, speed, sleep timer preference, breathing, fish mode
- Fish variety in Fluffy Fish: puff, puffer, eel, angel and moon-mouth shapes; yellow/amber/orange/coral/lime/pink/lilac/teal palette. The overlay on every effect stays yellow

## Round 5 (2026-11)
- MODE button top-right: cycles to the next effect and instantly flashes the effect name bottom-left (yellow glow)
- Insomnia help link bottom-right; URL PENDING from user (set INSOMNIA_HELP_URL in src/config.js)

## Backlog
- P2: devicePixelRatio support for retina sharpness
- P2: mouse/touch-reactive effects, speed/intensity sliders
