# Iteration 32 — Round 305
- Sundial: bigger arc (ends unchanged at insets.top+40; 30 px phone / 36 px iPad; seasonal factor 0.6..1), soft steady svg radial glows on sun (warmer near the horizon) and moon (brighter at full).
- Options panel foot: SunPlace line with reset to timezone / use my location (useSky resetToTimezone / askMyLocation / onPlace).
- Override: its glow breathes every 5 s; the options link glows while override is on; reduced motion = steady.
- Note: `expo export --platform ios` needs `--no-bytecode` here (aarch64 container, x86-64 hermesc).
- Deferred: GitHub source link (waiting for the URL); "override shows only secret modes" (pending clarification in requirements).
