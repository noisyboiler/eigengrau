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

## Backlog
- P2: devicePixelRatio support for retina sharpness
- P2: mouse/touch-reactive effects, speed/intensity sliders
