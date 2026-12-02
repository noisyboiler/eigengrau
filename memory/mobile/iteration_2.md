# Mobile iteration 2 — Round 226 list fonts
- Request: sleepless modes list title + names must match the morning modes list exactly.
- Finding: both lists render through the same components; preview computed styles were already identical.
- Change: explicit fontWeight "400", fontStyle normal, letterSpacing, lineHeight on the shared item and label styles (ui.tsx itemText, Sides.tsx label); big sleep/wake words get lineHeight = 1.25 × size.
- Verified in web preview: night list and morning list computed styles identical (title Mulish_400Regular 10px/14px, 3px, uppercase; names CormorantGaramond_400Regular 17px/22px, 400, normal).
- Note: requirements.md had no "Round 226" section when read. A stray empty file with a garbled name exists in /app/mobile (committed in 4ce05da); untouched.
