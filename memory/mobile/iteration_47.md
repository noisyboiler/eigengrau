# Iteration 47 — Round 325
- Secret modes moved out of the sleepless/sunrise lists into SecretRow (src/components/Sides.tsx), shown above the options link when revealed by "secrets" (options panel, now last), the sundial long press, or the 30 s hourly reveal; hidden while options is open.
- 5-minute auto-off (index.tsx secretsGoing): fade 1.2 s then override/secretPeek off; a playing secret keeps playing (acidUnlocked stays). Long press while secrets is on renews.
- Mayday removed everywhere (data, engine, asset, harness, visual bundle).
- OptionsPanel takes maxHeight and scrolls (sideways phones).
- Test scripts: /tmp/m325.py (layout + `timing`), /tmp/m325h.py (hourly), /tmp/m325i.py (ink). Date faked by init script; __secretScale shortens the 5 minutes.
- Known: the app has no cycle timer (website Round 297 not mirrored).
