# Iteration 48 — Round 326
- Faded list items are now pickable (Sides.tsx List); playing faded item opacity 0.7, others 0.32; note kept.
- Closed-side move effect (index.tsx) depends only on sides.night / sides.morning, so a faded pick keeps playing until a real change.
- Cycle unchanged (useJourney follows sides; secrets opens both).
- Tests: /tmp/m326.py (pick + 20 s), /tmp/m326t.py (real sunrise move).
