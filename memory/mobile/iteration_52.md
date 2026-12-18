# Iteration 52 — Round 352: charity line fades in and out
- Footer (Controls.tsx) owns useCharityCycle(aboutOn): Animated opacity 0 -> 1 -> 0, FADE 6000 / SHOWN 20000 / HIDDEN 40000 / FIRST_DELAY 3000 (1500 ms fades with reduced motion). Cycle starts once (started ref) the first time the about text is not on for 3 s; later about showings do not interrupt it. Timer in a ref, cleared on unmount.
- Hidden: container pointerEvents "none", link onPress undefined; accessibility label kept so screen readers always reach it.
- On the phone the about text only shows by itself on the first open; on later opens the line first appears 3 s after launch.
