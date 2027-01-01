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

## Round 6 (2026-11)
- Spotify embedded player (iFrame API, no keys), compact 80px, top-left; default Spotify "Sleep" playlist (37i9dQZF1DWZd79rJ6a7lp)
- Small "Spotify login" link (accounts.spotify.com, new tab); logged-in browsers get full tracks, others get previews
- Audio on/off button next to it toggles BOTH the Spotify music and the hum; Playing/Paused state shown; the embed shows the track and controls
- Embed 300px wide so Spotify's own play/pause shows; the audio button follows play/pause from inside the embed; music pauses when the sleep timer ends
- Audio button disabled until Spotify is ready; 600ms debounce; focus returns to the page after iframe clicks so shortcuts keep working

## Round 7 (2026-11)
- "hum" chip: plays a low hum continuously, independent of Spotify, the audio button and the sleep timer (AudioContext auto-resumes); press again to stop
- Yellow fish (hue 30-62, including the overlay fish) get soggy fat lips: pink sagging upper and lower lips that wobble, a wet glint, and a slow drip

## Round 8 (2026-11)
- Removed the Change effect button; MODE (top right) is the only effect switcher (Space does the same), and it flashes random rave colours every 180ms
- Like button at bottom centre: likes/unlikes the current effect, saved per visitor (localStorage `closed-eyes-likes`), heart burst animation
- Secret link to https://acidtechnoradio.dance: type "acid" or tap the "Closed Eyes" logo 5 times within 2s to reveal a neon card for 10s

## Round 9 (2026-11)
- Rave Secret Mode: finding the secret (type "acid" or tap the logo 5 times) makes the visuals pulse in neon rave colours for 5s (canvas hue-rotate/saturate/brightness plus a flashing neon overlay); re-triggering restarts the timers
- Insomnia link → NHS insomnia page https://www.nhs.uk/conditions/insomnia/ (new tab), label "Can't sleep? NHS insomnia help"

## Round 10 (2026-11)
- Right-hand "Your playlists" panel: paste any Spotify playlist/album link (URL or spotify: URI). Titles and covers come from Spotify oEmbed (no keys). Clicking an item loads it into the embed and plays it. The list is saved per visitor (localStorage `closed-eyes-playlists`); the built-in Sleep playlist is always listed. The panel can be collapsed (collapsed by default on phones)
- Site renamed to "Zepto World" (page title plus top-left logo)
- The last-played playlist is remembered (localStorage `closed-eyes-active-uri`) and loaded into the embed on the next visit

## Round 11 (2026-11)
- New 6th mode "Fat Fish Swarm": really fat yellow fish (new "fatty" shape) entering from all four sides and swimming across at angles, rotated to face their direction, with soggy fat lips. Fish that leave are respawned from a random side. Size and count scale with the viewport (5-11 fish), and swim targets are spread wide to avoid a central pile-up

## Round 12 (2026-11)
- Rave Fish Dance: during the secret rave, yellow fish (including the fat swarm) wiggle hard, shimmy and flash through neon colours (shared `rave.on` flag)
- Sleep story: a "Why I built Zepto World" link (shown as "My story" on phones) next to the insomnia link opens a dialog with the maker's note: "I can't sleep, so I want to help others sleep. I made Zepto World to help people fall asleep…"

## Round 13 (2026-11)
- New 7th mode "Microdot" (80s acid pill): a classic demo-scene plasma in acid-house colours (acid yellow, hot pink, cyan, lime, orange) overlaid with a grid of small black dots that warp and pulse in ripples from the centre. Squeeze brightens it, and the speed slider applies

## Round 14 (2026-11): big declutter
- Kept only: MODE (rave colours, top right), "hum" button (next to MODE), the Spotify player + "Spotify login" link (top left), the playlists box (right), the NHS insomnia link and the "Why I built Zepto World" story link (bottom right)
- Big H1 "Eigengrau" bottom-left on every mode (no mode name, counter, subtitle or flash). Tab title and logo are "Eigengrau"
- Story note now says only "sleepless patience"
- Removed: Like, audio On/Off, Playing/Paused text, sleep timer, bedtime, speed slider, breathe, follow/flee, squeeze, full screen, keyboard hint. Deleted Visualiser.js, SettingsBar, LikeButton, useSleepTimer, useSettings; the new root component is Stage.js. Kept the hidden features: Space = MODE, the "acid"/5-tap secret and rave, fish follow the pointer, and the remembered mode and playlist

## Round 15 (2026-11)
- "memory" button (top right, before hum): records the canvas visuals plus the app's own audio (the hum) for 23 seconds with MediaRecorder, shows a blinking red dot and countdown, then auto-downloads `eigengrau-memory-<time>.webm` (mp4 on Safari)
- Audio refactor: a shared AudioContext (audio.js) with an output bus to the speakers and a MediaStream destination, so the hum can be recorded
- Limitation: Spotify audio and the CSS overlays (vignette, grain, rave tint) aren't in the recording; Spotify's player is cross-origin and DRM-protected
- Phones: the chip row (memory/hum/MODE) sits on the top line, the Spotify player below it, then the login link and the "Eigengrau" logo; the memory chip has a fixed width with tabular digits so the countdown doesn't shift the layout

## Round 16 (2026-11)
- Header shows only a "full screen" link (top right; label switches to "exit full screen"). The top logo is removed; the 5-tap secret moved to the big "Eigengrau" H1
- Bottom right now holds memory/hum/MODE chips, the Spotify player plus login link, and the story/NHS links. The playlists box stays at the right (top 5rem)
- Closing the "sleepless patience" popup (X, Esc or outside click) plays a random loud noise EVERY time, picked from horn, siren, crash, boom, alarm and static (Web Audio, compressed, through the shared output so memory recordings capture it)
- New modes 08 Snake (auto-playing neon grid snake that hunts pink food and grows), 09 Worm (pink segmented earthworms with peristaltic wriggle over dark soil), 10 Cocktail (swaying martini glass with colour-cycling liquid, wave surface, rising bubbles, cherry on a pick, lemon wheel, lounge bokeh)
- Follow-ups: the loud noise has a 1s cooldown so rapid open/close can't stack blasts; the built-in Sleep playlist can't be added twice; the Spotify login link sits below the player

## Round 17 (2026-11)
- Backend added: Emergent Google Auth (auth.py: /api/auth/session, /me, /logout; users + user_sessions; cookie or Bearer), Stripe claimable sandbox Flow A (payments.py: /api/payments/checkout, /api/payments/status/{id}, /api/stripe/webhook; payment_transactions), db.py, setup_stripe.py (product memory_unlock, price lookup_key memory_unlock_30p)
- users.unlocked=true after a paid donation unlocks BOTH memory and acid for good
- The memory button was removed. Hidden triggers (useHiddenTriggers.js): type "memory" or hold the H1 for 2s → memory; type "acid" or 5 taps on the H1 → acid. When locked, the SecretGate dialog shows Log in with Google or Donate. A small red-dot countdown (top-left) shows while recording
- Payment return: /payment/success?session_id polls status, then shows "thanks"; /payment/cancel reopens the gate
- Donation set to 50p (the user's choice; Stripe's minimum is 50 US cents, so 30p was impossible). Price lookup_key memory_unlock_50p
- E2E verified (iteration 21): login → Donate 50p → Stripe test card → /payment/success → unlocked; memory and acid then work. Follow-ups: the Stripe product renamed to 50p, a 404 on the status poll goes straight to "failed", a checkout error message, Bearer logout, and the H1 triggers work while the HUD is idle
- Stripe sandbox claim link: https://dashboard.stripe.com/onboard_sandbox/YWNjdF8xVVhmZ0lJY2pEU0VPZ1NHLDE3OTQzMTM2ODkv100tws7kk3m


## Round 18 (Nov 2026)
- Removed Cocktail mode; added AFX mode (acid techno strobe, scope waves, glitch blocks, AFX text) as last mode
- Removed spiral/swirl: Kaleidoscope no longer rotates, rays are straight
- Added "303" chip: random TB-303 style acid riffs at random intervals (acid.js, useAcidSounds.js); AFX visuals jolt on riff notes

## Round 19 (Nov 2026)
- "acid raid" link to https://acidtechnoradio.dance/ (new tab): footer next to story/NHS, big button in AFX mode, and the 303 chip opens it when it's switched on
- Acid secret is free again (no login or donation). Memory still needs Google login and the 50p donation
- Tested: iteration_23 frontend 100%


## Round 20 (Nov 2026)
- Own Spotify control under the player: "play music"/"stop music" pill (green fill when playing), synced with Spotify's playback events
- HUM and 303 are now on/off toggles: off = dashed grey + hollow LED + OFF badge; on = solid lime + pulsing LED + ON badge
- Tested: iteration_24 frontend 100%


## Round 21 (Nov 2026)
- Invisible full-width 10px strip at the very bottom turns yellow on hover/tap and opens acidtechnoradio.dance in a new tab
- Removed falling white floaters (Afterglow) and the droplets from the fish lips. Fish lips are now pale pink
- Fuzzier circles (softer 4-stop glow gradient). Kaleidoscope dots are soft glows
- "Sleepy heaven" theme: twilight indigo, italic Cormorant Garamond title, Mulish UI text, lavender/pearl/pale-gold controls, haloed MODE
- Tested: iteration_25 frontend 100%

## Round 22 (Nov 2026)
- Hum tries to start on page open. If the browser blocks sound, a massive glowing "tap to start the hum" button appears in the centre (HumStartButton.js) and starts the hum
- Tested: iteration_26 frontend 100%


## Round 23 (Nov 2026)
- Heavenly Clouds mode (clouds.js, 11th mode): twilight-lavender sky, pre-rendered pastel cloud sprites drifting, fat yellow fish floating through
- Hum fades in linearly over 5s (separate fade gain node, so the LFO wobble is scaled too)
- Renamed site title and big heading to "Sleepy Heaven". Stripe product renamed "Sleepy Heaven memory unlock (50p donation)"
- Stripe go-live: user claims the account. Live needs the live secret key in production, the product/price created in live mode, and a live webhook
- Tested: iteration_27 frontend 100%

## Round 24 (Nov 2026)
- The hum sinks an octave lower over 40s, then a surprise: a soft heavenly chime arpeggio (random chord) while the hum swoops back up. Repeats every 45s (humSurprise.js)


## Round 25 (Nov 2026)
- Space now toggles the random acid sounds (303) on/off. It doesn't open the acid raid tab. MODE button still changes mode

## Round 26 (Nov 2026)
- Warm breeze: amber/peach blurred bands sweep across the page every 2.5–4.5 min (WarmBreeze.js), over any mode
- Acid things (303, acid raid links, acid strip, AFX mode in the cycle, rave) hidden until "acid" is typed or the title is tapped 5 times (session only). Acid sounds always start off

## Round 27 (Nov 2026)
- Snake: no length limit, no reset timer. It crashes only when trapped, when the grid is full, or on a very rare careless move once over 150 long (0.03%/step)
- Crash: the whole screen explodes (white flash, shockwave glow, 700+ shards plus body cells flying out, page quake and HUD blur). The snake respawns after ~3s
- After the crash, a soft generated lullaby (web audio, gain 0.05, 6s fade-in, 2 min) plays. Spotify can't be made soft

## Round 28 (Nov 2026)
- Snake: 3 glowing purple dots alongside the pink food. Eating one grows the snake by 2. The snake hunts the nearest food
- Round 31: the only snake sound is a ping, played whenever the snake eats any dot (pink or purple). Random sounds removed
- Round 32: every 2–4 min an orange pulsing dot appears. Eating it plays a scary noise (dissonant sinking saw drone, vibrato scream, noise rumble, ~3s) instead of the ping. While SLEEP is on it pings instead
- Round 34: ping is softer and rounder (880 Hz sine with an octave-below 440 and a faint 1320, 35ms attack, lowpass at 1.4 kHz, peak gain 0.1, 1.4s decay)

## Round 33 (Nov 2026)
- Colour bloom (ColourBloom.js): based on time on the site (sessionStorage start, ease-out, full after 30 min), all modes get more colour: canvas saturation up to 2.3x, plus a drifting rainbow layer in 'color' blend mode (adds hue, not brightness) up to 55%. The SLEEP black overlay sits above it, so the fade wins

## Round 35 (Nov 2026)
- Fish are drawn on a separate fish canvas layered above the colour bloom, so they stay yellow (useCanvasEffect passes fctx to effect.draw). Memory recording composites both canvases
- Scary orange dot: dark red flicker overlay for 1.5s (not while SLEEP is on)
- Snake high score: a "length | record" pill at the top in snake mode. Per-browser record in localStorage (sleep-site-snake-record), and "new record!" glows for 2.5s
- Story link renamed "Why I built sleep site"
- Round 37: snake ping removed completely. Pink and purple dots are silent. The orange dot keeps its scary noise and is silent while SLEEP is on
- Round 38: drippier crash blood: 48 splats (some from the top edge), each with 1–3 slow wobbly tapering drips that slow over time and run up to 75% of the screen, with glossy bulbs. The crash lasts ~5.4s (BOOM_LENGTH 130) and is-crashing 5.6s
- Round 39: darker, thicker blood (rgb 48,0,2, wider drips with a sheen stripe). Sleep lullaby: in the last minute of the sleep fade, a soft lullaby plays straight to the speakers (bypassing the faded master) and fades linearly to silence exactly at the end. Wake stops it
- Round 40: crash confetti and flying chunks removed (no debris). The explosion is just fire, smoke and blood over the storm drain. The only other confetti-like visual on the site is AFX mode's coloured glitch blocks (left as is)
- Round 44: Birdsong mode (birdsong.js, 12th standard mode): soft glowing birds that flutter and fly across while bird is ON and glide slowly when it's off. A "beat" toggle turns the ambient beat on/off (saved in localStorage). Shared snake record: GET/POST /api/snake/record in Mongo (snake_record collection, $max, capped at 20000), shown as "world best". Sleep playlist picker in the sleep panel (Sleep, Peaceful Piano, Deep Sleep, Night Rain): one tap loads the playlist and starts sleep
- Round 43: the "bird" toggle (Bird icon, AudioToggle) replaces PLAY/STOP MUSIC and turns Spotify on/off. HUM stays its own button. The "now playing" track name comes from playback_update.playingURI plus Spotify oEmbed (CORS OK). The Spotify iFrame API has no next/random-track method, so bird doesn't skip tracks
- Round 42: a soft "goodnight" (lowercase, pale gold, glow) appears in the middle of the screen during the last 30s of the sleep fade. Its opacity rises and falls on a sine curve and reaches 0 exactly at full black
- Round 41: Spotify tries to play on entry once ready, and if blocked it plays on the first tap or key anywhere (once only, so a manual pause is respected). An AFX-style ambient beat (ambientBeat.js: 92 BPM soft kick, ticks, detuned triangle pads, FM bells with delay) fades in over 40s starting 60s after arrival, for everyone, through the master so SLEEP fades it

## Round 36 (Nov 2026)
- Snake crash redone with a T2 storm-drain mood (crashFx.js): white flash and heavy shake over a perspective concrete canal, a rising fireball with black smoke, concrete and snake debris, blood droplets that pool on the floor, dripping blood splats on the screen and a pulsing red vignette. Colour bloom is hidden during the crash (.is-crashing). Respawn after ~3.5s
- Sleep countdown panel on the right (SleepPanel): shows the fade length (or time left once sleep starts) and a slider (5–120 min, step 5, default 30, saved in localStorage) with a start sleep / wake up button. It replaces the 20/60 picker. Moving the slider during sleep re-times the rest of the fade from the current darkness. Controls hide when idle; the countdown stays visible while sleeping

## Round 29 (Nov 2026)
- Mode list on the left (ModeList.js): every mode in italic serif, tap to jump straight to it, active mode in a gold pill. AFX is hidden until acid is unlocked. The MODE button stays. Mobile: a 2-column grid under the playlists. The acid popup moves to the top on mobile so it doesn't cover the list
- Tested: iteration_33/34 (fixes: list above footer z-index, mobile grid)



- Sleep button: pick a 20 or 60 min fade (SleepFade.js). Visuals fade to black, and web-audio (hum, 303, noises) fades to zero over that time. Spotify is paused at the end (the embed has no volume API). Sleep also turns off acid, the loud noise when the story closes and the hum's bell chime




- Tested: iteration_22 frontend 100%

## Backlog
- P2: devicePixelRatio support for retina sharpness
- P2: mouse/touch-reactive effects, speed/intensity sliders

## Round 30 (Nov 2026)
- Renamed to "sleep site" (tab and heading). Aptos font everywhere for visitors who have it, Figtree (Google Fonts) fallback
- Mayday mode (hidden until acid, like AFX): 180 BPM generated hardcore techno (distorted kick, open/closed hats, claps, detuned saw hoover riff) in mayday.js. Visuals: red kick strobes, scrolling hazard stripes, VU bars, shaking MAYDAY text. Stops when you leave the mode; SLEEP removes it


## Round 45 (Nov 2026)
- Tidy right panel: on short laptop screens (≤920px tall) playlists capped, sleep controls fold behind the countdown and open as a popover to its left; outside click closes.
- Dawn birdsong: waking from sleep (SLEEP chip, wake up, tap on black overlay once >60% dark) plays synthesized chirps + 12s pink dawn glow (Dawn.js).
- World record nickname: POST /api/snake/record returns holder token; POST /api/snake/name sets ≤12-char name; rude filter; holder extending own record keeps name (RecordName.js).
- Night Rain visuals: RainLayer canvas when Night Rain playlist is active and playing.
- Tested: iteration_38/39 pass.
- Backlog: mobile hum-start orb covers 2nd column of mode list until tapped (pre-existing); rude filter misses joined short-root compounds like "bigdick".

## Round 46 (Nov 2026)
- "acid site" link top-left (same font/size as "sleep site"), opens https://acidtechnoradio.dance/ in new tab, visible to all; mode list moved below it.
- Snake crash: all blood removed; now storm drain + fire then rain with ripples (crashFx.js).
- Mobile: hum-start orb is now a pill above the mode list; all modes tappable.
- Rude nickname filter blocks joined words (bigdick etc.) with a safe-word allowlist (Essex, Peacock, Sexton...).
- Tested: iteration_40 (all pass); follow-up fixes (mode list spacing on short screens with acid unlocked, more safe names) screenshot/unit-checked.

## Round 47 (Nov 2026)
- "acid site" link fades with other HUD when idle, returns on move/touch, hidden during SLEEP.
- Snake crash plays soft synthesized rain sound (rainSound.js); skipped during SLEEP.
- Night Rain: drops collect into glowing puddles along the bottom (RainLayer.js).
- Dawn: 14 glowing Birdsong birds fly in together during the pink dawn glow (Dawn.js).
- Tested: iteration_41 (puddles failed, then fixed and screenshot-verified).

## Round 48 (Nov 2026)
- Thunder during Night Rain: rare (45-120s) soft flash + quiet low rumble, skipped during SLEEP.
- Rain Window mode (rainWindow.js): misty window, bokeh city lights, trickling drops; open to all.
- Dawn fish yawn: yellow fish open mouths wide with sagging lips ~5s after waking.
- Puddles now separate glowing pools.
- Tested: iteration_42 all pass.

## Round 49 (Nov 2026)
- Removed all bell/chime/ringing sounds: hum-sink chime, ambient beat FM bells (+ echo), alarm noise; lullaby notes now swell softly (no struck ring).
- Tested: iteration_43 all pass.

## Round 50 (Nov 2026)
- Ambient beat rebuilt in an early-90s ambient techno style (SAW 85-92 inspired, original patterns): 112 BPM, detuned saw pads with slow filter sweep, tape wobble/saturation/hiss, 808-style kick, snare, swung hats, sub bass, soft filtered lead. Level raised 0.16 -> 0.34. No bells.
- Tested: iteration_44 all pass.

## Round 51 (Nov 2026)
- All rain visuals (crash rain/ripples, Night Rain drops/puddles/thunder flash, Rain Window drops/trails/beads) now hyper flashing colours via hyperColour.js, stepping every 500ms (≤3 flashes/s incl. thunder; thunder hue locked per flash). Sounds unchanged.
- Tested: iteration_45 all pass.

## Round 52 (Nov 2026)
- Ambient beat reworked in a dark SAW Vol II style: low detuned drone, cold clustered pads, wind noise, swells, generated reverb, faint slow thump every ~8s; level stays 0.34; no bells.
- Site-wide 3 flashes/s limit: scary flicker, rave canvas/layer, grain, secret pulse, Mayday kick visuals/stripes, AFX acid pulse, rave-dancing fish; crash-rain tint toned down (0.14 -> 0.04).
- Tested: iteration_46 (beat) + iteration_47 (measured flash rates all <= 3/s).

## Round 53 (Nov 2026)
- Google Analytics G-WBPD43XXSK (REACT_APP_GA_ID) in index.html with Consent Mode: denied by default, cookie note (accept/decline) remembered in localStorage sleep-site-consent; hidden during sleep.
- Tested: iteration_48 (sleep-hide fix applied after).

## Round 54 (Nov 2026)
- Drone Visual Shift: DroneShade.js eases a dark-blue multiply overlay (under the fish) in over the drone's 40s fade-in and back out over ~8s when BEAT is off; fish dim but stay yellow.
- Tested: iteration_49 all pass.

## Round 55 (Nov 2026)
- Removed pink lips from all fish (vessels.js drawLips/blob deleted); big dark mouths and dawn mouth yawn remain.

## Round 56 (Nov 2026)
- Slippery snake: every 45-100s for 10-16s, glossy/wet look, faster, overshoots turns 1-3 cells (safe moves only).
- Tron mode (tron.js): dark grid, cyan/orange light-cycle trails with look-ahead steering, fade-out derez, for everyone.
- Fish no longer breathe: mouth size constant (dawn yawn kept).
- Mobile mode list tightened (top 214px). Tested: iteration_51 all pass; Tron look-ahead + mobile spacing added after and screenshot-checked.

## Round 57 (Nov 2026)
- "zi site" link top-right (same font/size as acid site) -> https://www.zienzi.dance/ new tab; idle/sleep hide. Right column restacked: zi site, full screen, playlists, sleep panel (desktop); mobile row acid | full screen | zi.
- Tested: iteration_52 all pass.

## Round 58 (Nov 2026)
- Fish mouths replaced with soft blurred zipped lips (drawZip in vessels.js) in all modes; dawn yawn removed.
- Tested: iteration_53 all pass; softness/placement tweak after.

## Round 59 (Nov 2026)
- Simpler zips (faint line + tab), dawn unzip into a smile then back.
- Tron hum (tronHum.js) only in Tron, off during SLEEP.
- Live visitor counter: /api/presence/ping + /count (50s window, TTL index 1h), VisitorCount under title; fades idle, hidden in sleep.
- Cookie note role=region so 'acid' typing works on first visit. Mode list spacing tightened.
- Tested: iteration_54 (backend 100%, frontend fixes applied after).

## Round 60 (Nov 2026)
- Removed all rain visuals (crash rain/ripples, Night Rain drops/puddles, Rain Window mode); rain + thunder sounds kept (useNightRainThunder sound-only).
- BUG fixed: acid rave overlay never flashed (rave-out animation overrode rave-pulse opacity). Now outer layer fades, inner .rave-flash pulses 0.9/0.08 at 2.5 changes/s with neon conic pattern, 8s.
- AFX strobe now real-time every 0.9s (~1.1/s) and clearly visible.
- Tested: iteration_55 (bug fixed); AFX strobe tweak after.

## Round 61 (Nov 2026)
- DREAM MODE (effects.js dream): plain #07060d, only fish; overlays (vignette, grain, bloom, breeze, drone shade) hidden via .is-dream. Fish there get plump bubbly pink lips (mouthStyle.bubbly); zips elsewhere.
- Tested: iteration_56 all pass; overlay hiding added after.

## Round 62 (Nov 2026)
- DREAM MODE renamed "yellow blobby fish" (id dream): yellow puffer/puff fish with bubbly lips on plain dark; dawn turns lips into a smile.
- Removed Fluffy Fish and Fat Fish Swarm modes, fish from Heavenly Clouds, and the drifting fish overlay from all other modes.

## Round 63 (Nov 2026)
- "nothing site" link bottom-right (same corner font) -> https://404.com/ new tab; idle/sleep hide. Bottom-right cluster stacks above it; on short desktop screens the sleep countdown sits left of the playlists box; mobile corners share 2.15rem and sleep/nothing share a row.

## Round 64 (Nov 2026)
- Heavenly Clouds mode removed (clouds.js deleted); saved 'clouds' falls back to Eigengrau.
- Saved 'clouds' now falls back to Tron (root note for Round 64).

## Round 65 (Nov 2026)
- New visitors (and unknown/acid saved modes) default to Tron; returning visitors resume.
- New 'soggy floppy fish' mode (effects.js soggy): fluffy yellow fish, slow, droopy tilt, squash/stretch wobble, slow sinking bob; fish only here and in yellow blobby fish.

## Round 66 (Nov 2026)
- Removed 'nothing site' link; bottom-right and sleep panel layout restored to the pre-Round-63 arrangement.

## Round 67 (Nov 2026)
- Sleep countdown: all site sound runs through master 'out' gain, linear to 0 at 0:00 in step with visuals; end lullaby now starts at the current faded level and only fades.
- Spotify embed has no volume API, so 10 min before end a soft site cover sound (brown noise + low pad, sleepHandover.js) swells in, Spotify pauses under it, then the cover fades to silence at 0:00. Waking stops the cover and resumes Spotify if sleep paused it.

## Round 68 (Nov 2026)
- New 'circuit board' mode (circuit.js): Tron-like look-ahead traces, ~2x faster, brighter glow, PCB background with chips/vias, solder pads at turns; fade-out derez; for everyone.
- Root colour choice 'classic': green board, gold/copper traces, bright white/cream signals racing along them.
- Entering circuit board mode switches Spotify to Boards of Canada (spotify:artist:2VAvhf61GgLYmC6C8anyX1); music keeps playing after leaving until another playlist is picked.

## Round 69 (Nov 2026)
- Removed soggy floppy fish (saved -> Tron). Birdsong mode renamed 'Bats' (id birdsong kept): glowing bats flitting, faster when bird ON; dawn birds unchanged.
- Circuit board BoC switch now waits for Spotify ready (AudioCluster onReady).

## Round 69 (Sep 2026) - DONE
- Removed "soggy floppy fish" mode; saved soggy falls back to Tron. Circuit board waits for Spotify readiness before loading Boards of Canada. Tested iteration_65 (100%).

## Round 70 (Sep 2026) - DONE
- Added "silent blip" mode (id: milkyway, frontend/src/milkyway.js): slowly drifting Milky Way band, galactic haze, dust lanes, softly twinkling stars. Available to everyone, no sound changes, no flashing. Tested iteration_66 (100%).

## Round 71 (Sep 2026) - DONE
- Removed all fish mouth/lip drawing (bubbly pink lips, zips, dawn smile) from vessels.js; Stage mouthStyle and Dawn startDawnUnzip removed. Yellow blobby fish are now plain blobs with an eye highlight. Tested iteration_67 (100%).

## Round 72 (Sep 2026) - DONE
- Removed Bats mode (birdsong effect + birdFlags); saved birdsong falls back to Tron; dawn birds/birdsong kept.
- Added "star wars" (starwars.js): deep starfield, hyperspace jump every 17s with radial streaks, smooth ramp.
- Added "donnie darko" (darko.js): dark cloudy moonlit sky, jet engine silhouette slowly falling behind drifting clouds, faint countdown from 28:06:42:12. Awaiting user's preferred Darko feeling (tunnels / engine / countdown).
- Tested iteration_68 (100%).

## Round 73 (Sep 2026) - DONE
- Removed the "bird" button (AudioCluster.js). Spotify play/pause via the embed's own controls; NOW PLAYING kept; music-on-entry, sleep handover, circuit -> Boards of Canada still work. Spotify login link right-aligned. Tested iteration_69 (all flows pass; alignment issue fixed and re-checked).

## Round 74 (Sep 2026) - DONE
- Safety STOP button (SafetyStop.js): top-centre, always visible (even idle); Escape toggles. Suspends shared AudioContext (audio.js audioStop flag blocks auto-resume), pauses Spotify (re-pauses every 500ms), freezes canvas, opaque dark overlay. Resume restores and resumes Spotify only if it was playing. Music-on-entry ignores Escape/stop.
- Removed horizontally drifting clouds: WarmBreeze (deleted), donnie darko cloud layer, colour-bloom rainbow overlay (bloom-drift). --bloom saturation var kept. Phosphenes kept.
- Tested iteration_70 + retest iteration_71 (100%).

## Round 75 (Sep 2026) - DONE
- Per-mode Spotify music (modeMusic.js MODE_MUSIC): every mode change loads that mode's artist page (skipped during SLEEP). Circuit keeps Boards of Canada.
- Personal per-mode playlists: pin button on each playlist item pins it to current mode; mode-music-row shows current mode's music with reset; stored in localStorage 'closed-eyes-mode-music'.
- Mobile: open playlist panel now sits above the mode list. Tested iteration_72 (desktop all pass; mobile overlap fixed and re-checked).

## Round 76 (Sep 2026) - DONE
- Removed tron, circuit board, star wars, donnie darko modes (files deleted), Tron hum (tronHum.js), and their music (Daft Punk, Boards of Canada, Vangelis, Tears For Fears). Default/fallback mode is now Eigengrau. Tested iteration_73 (100%).

## Round 77 (Sep 2026) - DONE
- Gentle Welcome: on every page load a black overlay (welcome-fade, z 9000, pointer-events none) fades out over 7s after a 0.6s pause, revealing Eigengrau. STOP button (z 9999) stays on top and usable; STOP pauses the fade. Tested iteration_74 (100%).

## Round 78 (Sep 2026) - DONE
- Removed Kaleidoscope, Microdot, Worm, Snake modes and their music (Four Tet, Autechre, Burial, Kraftwerk). Snake removal included score UI, world record + nicknames (backend snake.py/router deleted, snake_record collection dropped), orange dot + scary noise/flash, crash quake/fire/rain sound. Saved removed modes -> Eigengrau.
- Modes now: Eigengrau, Phosphenes, Afterglow, yellow blobby fish, silent blip (+ AFX, Mayday after "acid"). Tested iteration_75 (backend 100%, frontend 100%).

## Round 79 (Nov 2026) - DONE
- Removed top-left "acid site" link (ACID_SITE_URL removed) and bottom-left "sleep site" heading (tap/hold triggers removed; typing "acid"/"memory" still works). Visitor counter stays bottom-left. Top-right link now reads "zi enzi" (https://www.zienzi.dance/). Tab title still "sleep site". Tested iteration_76 (100%).

## Round 80 (Nov 2026) - DONE
- Removed Phosphenes (Tycho) and Afterglow (Jon Hopkins); saved -> Eigengrau.
- "yellow blobby fish" renamed "Dying to Sleep" (id dream), mood "cannot sleep": dark, blurred (CSS blur 10px), eyeless, tailless yellow blobs whose shapes mutate (drawMutantFish), on Eigengrau's background (grey static + faint sparks, vignette/grain now shown). Blood-vessel background tried then replaced per user.
- "silent blip" renamed "sleep" (id milkyway): no rotation; band undulates and changes shape (strip offsets + breathing haze clumps).
- Modes: Eigengrau, Dying to Sleep, sleep (+ AFX, Mayday after "acid"). Tested iteration_77 + iteration_78 (100%).

## Round 81 (Nov 2026) - DONE
- Default music for every mode (incl. AFX, Mayday): 50/50 random per mode change between Brian Eno "Apollo" (Extended, spotify:album:1Km58i317Pm5bQR3wPHKcO) and Stars Of The Lid. Pins still win. MODE_MUSIC map removed (modeMusic.js pickDefaultMusic).
- Ambient sound (ambientBeat.js, after 60s) reworked Apollo-style: no thumps/dust, sine/triangle swelling pads in open major voicings, slow gliding sine voices, no bells (__ambientStyle 'apollo').
- New mode "Sleep Paralysis" (paralysis.js): violet-grey static, blurred shadow figure that slowly grows/fades at one side (46s cycle), REM eye-glow saccades, breathing vignette. Tested iteration_79 (100%).

## Round 82 (Nov 2026) - DONE
- Mode changes no longer switch/stop music; per-mode pins removed. Music comes from house track lists (modeMusic.js: 23 Apollo Extended + 10 Stars Of The Lid tracks), 50/50 source pick. "refresh music" button loads a different random house track; house tracks auto-continue to another at track end. Pasted playlists still work.
- Sleep Paralysis: Spotify paused (resumes same track on leaving), hum/beat/acid sounds silent, music-on-entry held; quiet varying tinnitus (tinnitus.js: soft 3.8-8.2kHz sine tones + faint swept hiss). Refresh disabled there.
- Sleep Paralysis visuals: eye glows removed; random scenes every 28-60s (figure position/size, tint, door-light slit, creeping shadow hands, ceiling shadow, chest-weight darkness). Tested iteration_80 (100%).

## Round 83 (Nov 2026) - DONE
- New mode "Hypnagogic Hallucinations" (hypnagogic.js + hypnoSounds.js): rising dots and ledges (falling feeling) with random lurches; random noises (whisper, knock, creak, name-call, buzz, rush) and compressed bangs every 2.5-9s; light flashes (random + on bangs), min 1.2s apart. Silent during SLEEP/STOP.
- Per user: music stops in this mode like Sleep Paralysis (Spotify paused + resumed on leaving, hum/beat/303 silent, refresh greyed). Tinnitus only in Sleep Paralysis.
- Music-on-entry now waits while in a silent mode, so music still auto-starts on the first click after leaving. Tested iteration_81 + iteration_82 (100%).

## Round 84 (Nov 2026) - DONE
- New mode "Eyelid Hallucinations" (eyelid.js), music plays as normal. Per user follow-up: full-screen, centred, dulled 50% and darkened, disturbing scenes cycling every ~2.4s (0.6s crossfade): gilded icon saint with hollow face, triptych of saints, stained glass, dark corridor with distant figure, distorted hollow-eyed face, figure peering from doorway (TV scanlines/static on horror scenes).
- "sleep" mode renamed "Sleep". Entering Sleep starts a 60-minute soft-orange countdown top middle (SleepModeCountdown.js); at zero all sound off (via silent), visuals carry on. Soft train track noise (trainTrack.js) only in Sleep mode, continues after zero; STOP silences it.
- SLEEP button default 60 min (unsaved visitors), slider 5 min to 3 h.
- Tested iteration_83 + iteration_84 (100%).

## Round 85 (Nov 2026) - DONE
- Spotify removed completely: player, login link, playlists box, refresh music, now playing, sleep-panel "sleep to" playlists, sleep-fade Spotify handover, Night Rain + thunder. Deleted SpotifyPlayer.js, AudioCluster.js, PlaylistPanel.js, modeMusic.js, sleepHandover.js, RainLayer.js; dead CSS cleaned.
- Site's Apollo-style ambient is always on (starts as soon as audio is allowed, no 60s wait); beat toggle removed. Silenced by SLEEP fade, Sleep mode countdown, safety STOP, Sleep Paralysis, Hypnagogic Hallucinations.
- Tested iteration_85 (100%).

## Round 86 (Nov 2026) - DONE
- "Sleep" mode renamed "Now Sleep" and moved to the end of EFFECTS so it is always the last item (also after AFX/Mayday appear). One-line gap above it (li.ml-gap; full-width row on mobile grid). New modes must be inserted before milkyway. Tested iteration_86 (100%).

## Round 87 (Nov 2026) - DONE
- Eigengrau background much darker (static base 7+rand*9, reduced breathing, dimmer sparks; mean ~13/255, was ~37). "Desperate for Sleep" (renamed from "Dying to Sleep", id dream) shares it, so equally darker; fish unchanged. Tested iteration_87 (100%).

## Round 88 (Nov 2026) - DONE
- Hypnagogic Hallucinations: pure black background (canvas + .stage.is-black hides navy vignette/grain), rising "stars" removed; only very faint passing ledges + flashes (>=1.2s apart).
- Sounds now noise-only, no oscillators: short sharp loud bangs, door slams, head explosions, electric fuzz, knocks, footsteps; hard limiter (-8dB, 12:1). STOP/SLEEP still silence. Tested iteration_88 (functional 100%; navy-edge design issue fixed after and checked by screenshot).

## Round 89 (Nov 2026) - DONE
- New mode "Exploding Head" (explodingHead.js + useExplodingHead in hypnoSounds.js), above Now Sleep: total black (is-black), noise-only crack/bang every 3-12s with a white jagged fracture + glow fading over 0.7s (flashes >=1.2s apart). Music/ambient/hum silent; STOP/SLEEP silence it.
- Now Sleep breathing pulse: stars and Milky Way band swell over 4s and fade over 6s (10s cycle, window.__breath).
- Tested iteration_89 (100%).

## Round 90 (Nov 2026) - DONE
- Bang/explosion sounds (hypnoSounds.js boom) now muffled real-explosion booms (lowpass sweep, sub rumble, crackling debris), no hi-hat crack; noise-only, limiter kept.
- Flashes in Exploding Head and Hypnagogic are a violent orange + white-hot full-screen blast (drawBlast in explodingHead.js, 650ms fade), no lightning lines; Hypnagogic blast drawn over its vignette so edges are fully orange. Min flash gap 1.2s. Tested iteration_90 (100%).

## Round 91 (Nov 2026) - DONE
- Exploding Head now plays the site's Apollo-style ambient under the booms (useAmbientBeat(!silent || exploding)). Hum stays off there; Hypnagogic and Sleep Paralysis still have no music. Booms, orange flashes, STOP/SLEEP unchanged. Tested iteration_91 (100%).

## Rounds 92-94 (Nov 2026) - DONE
- R92: Hypnagogic violent screen shake on each flash/bang and lurch (CSS transform on canvas, up to ~38px + rotation, decays 0.7s; constant scale 1.08 in this mode so no zoom pop); none during SLEEP; STOP freezes; cleared on mode change.
- R93: right-side sleep panel only shows while SLEEP is running or in Now Sleep mode.
- R94: Exploding Head ambient ducks to 15% after each boom, holds ~1.2s, swells back over ~4s (ambientDuck). zi enzi link 60% smaller. Now Sleep moved out of the mode list to bottom-left above the visitor counter, 20% larger (NowSleepLink, same testid).
- Tested iteration_92 (100%).

## Round 95 (Nov 2026) - DONE
- "tap to start the hum" button removed (HumStartButton.js + CSS deleted). Top-centre button flips START/STOP (SafetyStop.js). On load tries to resume audio; if the browser allows sound it starts straight away (hum on, ambient, visuals); otherwise shows START over the dark screen. START begins sound + visuals (first start turns hum on); STOP freezes + silences; Escape toggles. If Escape starts while audio is still blocked, the next click/tap/key unlocks the sound.
- Tested iteration_93-95 (100% after fixes).

## Round 96 (Nov 2026) - DONE
- Every page load (first visit or refresh) opens on Eigengrau; saved-mode localStorage ('closed-eyes-settings') no longer read or written. Tested iteration_96 (100%).

## Round 97 (Nov 2026) - DONE
- Booms (hypnoSounds.js boom) rebuilt as realistic muffled explosions: no click/hi-hat transient and no pitch-swept kick; soft-attack pressure wave, 4-6 randomized overlapping low rumble layers, rolling crackle debris, closing muffle lowpass, generated 3.2s convolution room reverb. Noise only, limiter kept, flashes unchanged.
- "Desperate for Sleep" renamed "Desperation".
- MODE button removed (RaveModeButton.js deleted); modes chosen only from the left list + Now Sleep link; acid modes still appear when typed.
- Tested iteration_97 (100%; boom onset rises gradually, 99.5%+ energy below 1kHz).

## Round 98 (Nov 2026) - DONE
- Exploding Head + Hypnagogic sound palette (hypnoSounds.js): bomb, firework, door slam, gunshot, clap, crashing wave, breaking glass, electrical buzz, fizz, distant siren, low roar, thunder, plus an occasional (5%) dry whisper hard-panned to one ear. Each ~0.5-1s, short 1.1s room reverb, random pan, limiter kept. Hypnagogic also keeps knock/footsteps. Only impact sounds flash (<=3/sec). STOP/SLEEP silence all.
- Tested iteration_98 (100%).

## Round 99 (Nov 2026) - DONE
- Renamed Desperation -> "Insomnia", Exploding Head -> "Exploding Head Syndrome".
- ModeList shows an NHS link (data-testid nhs-mode-link) under the mode list for the selected illness mode: Insomnia, Sleep Paralysis, Hypnagogic/Eyelid (hallucinations page), EHS (NHS sleep problems page, because NHS has no EHS page). None on Eigengrau, Now Sleep, or acid modes.
- Tested iteration_99 (100%).

## Round 100 (Nov 2026) - DONE
- Eigengrau only: centred "the colours of closed eyes" slowly blurs in, holds, then blurs out on a 26s loop (Stage.js eigengrau-description, App.css .site-desc). Paused by STOP.
- Tested iteration_100 (100%).
- Round 100 change: description shrunk to 10% size (about 3px on desktop, 1.8px on mobile; blur scaled to 1.4px). Each cycle picks a random position (10-90%) and colour (SiteDesc.js, onAnimationIteration). Tested iteration_101 (100%).

## Round 101 (Nov 2026) - DONE
- Secret Reveal: tapping the tiny Eigengrau line (now a button) grows it to 7x for 4.5s, then shrinks it away and re-rolls its position (left 22-78%).
- Text is now "we are the colours of closed eyes" in the Rubik Glitch font (overrides the global Aptos !important rule).
- Footer insomnia link removed; each illness mode has one NHS link (nhs-mode-link).
- Waking Jolt: 5% of sound events in EHS/Hypnagogic are an extra-loud jolt (1.8x into the limiter) with a white flash and a strong shake. Flash gap stays at least 1.2s; STOP and SLEEP block it. Tested iteration_102 (100%).

## Round 102 (Nov 2026) - DONE
- maybeEcho (audio.js): about 50% of sudden sounds (hypnoSounds play() for EHS/Hypnagogic, and noise.js playRandomNoise) get an echo (0.28-0.42s delay, 0.35 feedback, lowpass) plus a soft 2.4s reverb, through the existing limiters. Tested iteration_103 (100%).

## Round 103 (Nov 2026) - DONE
- New "Nocturnal Pruritus" mode (pruritus.js): about 340 tiny wriggling flesh-tone dots on near-black, no flashes. Placed before the acid/Now Sleep entries. NHS link "itchy skin" (https://www.nhs.uk/symptoms/itchy-skin/).
- Sound (pruritusSounds.js): noise-only quiet fingernail scratch bursts and sheet rustles every 1.5-5s, random pan. Ambient music stays on. STOP/SLEEP silence it.
- Now Sleep link +50% (1.656rem desktop, 1.548rem mobile). Tested iteration_104 (100%).

## Round 104 (Nov 2026) - DONE
- Group Night mode (GroupNight.js): a "group night" header button or the G key hides all controls and the cursor, shows a 5s hint, and makes the sound fuller (+6dB low shelf, +2.5dB presence, 1.5x gain) through an always-on master limiter (audio.js). Esc still stops/starts, and START shows while stopped. G again leaves the mode. The Fullscreen API is deliberately not used, because browsers swallow Esc in fullscreen. Tested iteration_105 (100%). Follow-up fixes: blur the button after click, ignore G while a dialog is open, keep the hint on one line on mobile.

## Round 105 (Nov 2026) - DONE
- Removed the "zi enzi" top-right link (ZI_SITE_URL removed from config).
- Removed the Eigengrau drifting description and tap-to-reveal (SiteDesc.js, its CSS and the Rubik Glitch font deleted). Eigengrau shows no text. Checked by DOM check.

## Round 106 (Nov 2026) - DONE
- Now Sleep countdown synced with SLEEP: useSleepModeCountdown(active, sleepMins) gives one endsAt; the SLEEP panel ("sound off in" / "asleep in") and the orange countdown show the same time; the slider changes both (keeps elapsed time). SleepFade takes an endsAt prop so a fade started in Now Sleep ends exactly with the countdown.
- The train track connects after the master fade gain (audio.js `post`), so it keeps playing after the countdown ends and is not in Memory recordings. Tested iteration_106/107 (100% after fix).

## Round 107 (Nov 2026) - DONE
- Mode list heading now reads "sleepless modes".
- New "Parasomnia" mode (parasomnia.js): dim grey static with a constant, surging canvas shake, no flashes, total silence (hum/ambient/acid gated, and no story-close noise). SLEEP is disabled and switched off on entry with no dawn glow. NHS link: sleepwalking. A centred "wake up" button (parasomnia-wake-button) returns to Eigengrau. STOP/Esc freezes it.
- Tested iteration_108 (100%); dawn/story-noise follow-ups applied after the test.

## Round 108 (Nov 2026) - DONE
- New "Phosphenes" mode (phosphenes.js): a dark room with a centred, muted daylight-through-eyelids patch (dull warm grey/peach) that grows smoothly over 45s (smoothstep, clamped frame dt so STOP freezes it) until it fills most of the screen. No flashing. Ambient music stays on. NHS link: floaters and flashes (https://www.nhs.uk/symptoms/floaters-and-flashes-in-the-eyes/).
- .is-bright stage class hides vignette/grain/drone shade and puts dark glass panels behind the HUD (mobile margins fixed). Tested iteration_109 (100%); the dull colours, NHS link and mobile spacing were checked by screenshot after the test.

## Round 109 (Nov 2026) - DONE
- Phosphenes redrawn as daylight through closed eyelids, not a sun disc: per-pixel low-res glow with no edge, warm red-orange (deep red when dim, salmon when bright), gently uneven (very large slow value-noise swell), brighter above and dimmer at the lid edges. The fabric/curtain look was dropped. Still grows smoothly from the centre over 45s, no flashing; ambient music and NHS link kept. Checked by screenshot at 15s and 42s.

## Round 110 (Nov 2026) - DONE
- Ambient music (ambientBeat.js) now has 5 variations in a "darker and deeper as the night goes on" order: apollo (original) -> re-entry -> lunar -> deep field -> abyss (lower drones, darker pads, slower bars, more wind). Each holds 210s and then crossfades over 50s. It stops at abyss with no loop, and progress is kept across silent-mode restarts (resets on reload). Variations don't advance while STOP is on. All silencing goes through the shared bus, as before. Tested iteration_110 (100%).

## Round 111 (Nov 2026) - DONE
- The left "sleepless modes" list is always visible and clickable (opacity 1, z-index 9999) through idle, Group Night, the stopped/START screen, the intro fade and every mode. Only during SLEEP does it drop under the fade overlay (z 8 < 9), so it darkens with the screen.
- The STOP side of the safety button now reads "hard stop", with a hover tooltip "stop all music and effects instantly" (data-tip ::after). The button is 25% larger. START and Esc are unchanged. Tested iteration_111 (100%).

## Round 112 (Nov 2026) - DONE
- Clicking "Eigengrau" in the mode list starts the site at once (same as START) from the initial START screen or from hard stop. The click counts as the audio gesture. Other modes picked while stopped stay stopped. Checked by Playwright script (stopped -> Eigengrau click -> running, ambient on).

## Round 113 (Nov 2026) - DONE
- The full screen link uses true browser fullscreen (fullscreen.js: requestFullscreen with navigationUI "hide", webkit prefixes for Safari). In Chrome/Edge, Keyboard Lock captures Esc, so Esc stays hard stop inside full screen (hold Esc to leave). Other browsers still use Esc to leave full screen.
- Added manifest.json (display fullscreen) and Apple/mobile web-app meta tags, so a home-screen install opens with no browser bars (iPhone Safari has no page fullscreen API). Checked by Playwright: fullscreen on, Esc locked, Esc -> hard stop while still fullscreen.

## Round 114 (Nov 2026) - DONE
- Rotate (Rotate.js): a "rotate" chip in the bottom-right. When on, a panel shows "every Ns" and a slider (60-1000s, step 20, final stop = "indefinite"). The default is 120s and the setting is saved in localStorage. It moves through EFFECTS in list order plus Now Sleep, with AFX/Mayday only after "acid". Picking a mode manually resets the timer. Hard stop pauses it. While SLEEP is on, Parasomnia is skipped so the fade isn't cancelled.
- Tested iteration_112 (95%). Mobile panel overlap on Now Sleep fixed afterwards (fixed panel at bottom right; elementFromPoint confirms the link is clickable). Saved slider value clamped to 60-1020.

## Round 115 (Nov 2026) - DONE
- Group Night removed completely: header link, G shortcut, hint, hidden-controls CSS and fuller-sound EQ (GroupNight.js deleted, setGroupSound removed). The master limiter (threshold -3, ratio 20) stays on all output, and the train track's `post` now feeds the limiter directly. Rotate and full screen are unchanged. Checked by Playwright: no group button or hint, G does nothing, music runs.

## Round 116 (Nov 2026) - DONE
- The "full screen" link moved from the top right into the left mode list, just above the "sleepless modes" heading (ModeList `top` prop). It behaves the same and is now always visible with the list. The empty top-right header was removed. Checked by Playwright on desktop and mobile: link above the heading, clicking enters/exits true full screen.

## Round 117 (Nov 2026) - DONE
- The top safety button reads "wake up" while running (tooltip "stop all music and effects instantly, then wake up in Eigengrau"). Click/Esc does the same instant stop as before. Any START after a stop lands on Eigengrau (Stage wasStopped effect).
- Parasomnia's centre wake up button removed.
- Rotate ends on Now Sleep and switches itself off (no loop).
- Tested iteration_113 (100%). Tooltip hover is now limited to hover-capable devices so it doesn't stick on mobile.

## Round 118 (Nov 2026) - DONE
- In the bottom-left "Now Sleep" link only the word "Sleep" is dark orange (#c2510f, darker #9a3a05 when active). "Now" is unchanged. Checked by screenshot.

## Round 119 (Nov 2026) - DONE
- The "full screen" link moved to the top-left corner (fixed .fs-corner, rendered in Stage, z 9999 so it's always visible; drops under the SLEEP fade like the mode list; dark pill backing in Phosphenes). The ModeList `top` prop was removed. Checked by Playwright on desktop and mobile: link at the top left, opacity 1 after idle, clickable, enters full screen.

## Round 120 (Nov 2026) - DONE
- The "full screen" link's left edge now lines up exactly with the "sleepless modes" heading text (desktop left calc(2.5rem + 0.65rem), mobile calc(12px + 0.3rem + 0.65rem), with matching rules for Phosphenes' panel padding). Measured equal to 0.1px: desktop 50.4/50.4, mobile 27.2/27.2, Phosphenes 64.8/64.8 and 36.8/36.8.

## Round 121 (Nov 2026) - DONE
- Round 120 alignment undone: full screen link back at left 1.5rem desktop / 1rem mobile (top-left corner).
- Now Sleep link: each click grows it 8% (--ns-scale) and lowers the ambient music 8% (setAmbientLevel), up to 8 clicks (1.64x size, 36% volume). Session only.
- Hypnagogic: only the lights changed. The orange/white blast is replaced by a slow warm sunrise glow (3.5s rise, 10s fade, separate glows per event). Sounds, bangs and the violent shake are as before.
- Shake bug (never visible): both Hypnagogic (black) and Parasomnia (per-frame random static) had featureless backgrounds, so moving only the canvas looked still. Hypnagogic now shakes the whole .stage. Parasomnia has a fixed blotchy texture and no overscale. The shake ignores Reduce motion (user choice). Body background is black behind the shaking stage in black modes.
- Tested iteration_114/115 (100%, including Reduce motion on/off).

## Round 122 (Nov 2026) - DONE
- Site title is "Eigengrau" (tab, og:title, twitter:title, manifest name/short_name) and the description is "Sleepless" (meta description, og/twitter description). No on-screen text added.
- Twitchy human figures for Parasomnia were built, then cancelled by the user and removed. Parasomnia is back to the Round 121 version (shaking fixed grey texture, silent, SLEEP off, top wake up button). Tested iteration_116 (metadata 100%).

## Round 123 (Nov 2026) - DONE
- Parasomnia is no longer silent: removed from the `silent` set, so the ambient music (and its darker night progression) and hum play there. Shake, SLEEP off and wake up/Esc are unchanged.

## Round 124 (Nov 2026) - DONE
- Turning rotate on always jumps to Eigengrau first, then moves through the list in order and ends on Now Sleep (switching itself off). This replaces "start from the current mode".

## Round 125 (Nov 2026) - DONE
- The full screen link now sits on the same edge frame as the other corner elements: 40px from the top and left on desktop (matching the bottom-left and bottom-right blocks' 40px), and 20px on phones (matching the 20px side margins).

## Round 126 (Nov 2026) - DONE
- The top safety button moved 20px lower (desktop top 34px, mobile 74px). While running it reads exactly "if you want to wake up, click here" (no uppercase, slightly smaller on phones so it fits). The START label and all behaviour are unchanged.

## Round 127 (Nov 2026) - DONE
- The story text (SleepStory.js, the only place with "sleepless patience") now reads exactly "I still have sleepless patience".

## Round 128 (Nov 2026) - DONE
- In full screen only (.stage.is-full), when idle (3s with no mouse move, tap or key) every control fades out: mode list, full screen link, wake up/START button, Now Sleep, bottom row, cookie note and the Now Sleep countdown. The cursor is hidden too. Any mouse move, tap or key brings them back. Outside full screen the mode list is still always visible. Esc still works while hidden.

## Round 129 (Nov 2026) - DONE
- MUTE button (mute-button) in the bottom-right row after SLEEP and HUM. It sets a final gain node after the master limiter (audio.js setMuted) to 0, so all site sound (music, hum, booms, train) is silenced while the visuals keep running. Pressing it again restores sound. It is separate from wake up.
- Round 129 input: mute is never remembered. Every visit or reload starts with sound on (in-memory state only, default false).

## Round 130 (Nov 2026) - DONE
- The Round 128 auto-hide now applies all the time: after 3s with no mouse move, tap or key, all controls fade out (mode list, NHS link, full screen, wake up button, Now Sleep, bottom row incl. rotate/SLEEP/HUM/MUTE, cookie note, Now Sleep countdown) and the cursor hides. The next input brings them back. The START button stays visible while stopped. This replaces the Round 111 "mode list always visible" rule. Esc works while hidden.

## Round 131 (Nov 2026) - DONE
- The M key toggles MUTE like the button, even with all controls hidden. The toggle waits 600ms and is cancelled if another letter follows, so typing "memory" (or any word) never mutes and still unlocks the memory secret.

## Round 132 (Nov 2026) - DONE
- Ambient music pulse made steady: the swell now plays on every bar (one even pulse every 5-8s depending on the version, Apollo 5s to Abyss 8s) with a fixed, symmetric breathing envelope and fixed filter sweep (no randomness). Glides come on a fixed schedule (every 4 bars, mid-bar). Pads unchanged. No drums. The five versions and their blending are unchanged.

## Round 133 (Nov 2026) - DONE
- The rotate chip now reads exactly "cycle through sleepless modes and end with sleep" (lower case; ON/OFF state and slider kept; behaviour unchanged). On phones it takes its own row in the bottom chips so it never covers SLEEP/HUM/MUTE.

## Round 134 (Nov 2026) - DONE
- Cycle slider is now in minutes: 1-60 min (step 1), default 2 min, final position "indefinite" (61). Saved under sleep-site-rotate-mins. An old seconds setting (sleep-site-rotate-secs) is converted to the nearest minute (1-60; 1020 becomes indefinite) and the old key removed.

## Round 135 (Nov 2026) - DONE
- Removed the duplicate orange top-middle "sound off in" countdown in Now Sleep (the SleepModeCountdown component). The SLEEP panel countdown (useSleepModeCountdown) is unchanged: sound goes off at the end and the train keeps playing.

## Round 135 (Nov 2026) - DONE
- Removed the duplicated orange "sound off in" countdown from the top middle of Now Sleep (and its CSS). The SLEEP panel countdown is unchanged.
- Bug "we cannot hear the train tracks": the train measured -47 dB RMS with nearly all energy below 300 Hz (inaudible on laptop speakers). Fix: rumble lowpass 520 Hz at gain 0.35, a 700 Hz rail hum, and clacks on their own white-noise buffer at 1.1-1.4 kHz with a sharp 2 ms attack and higher peaks. Now about -25 dB RMS, peak about -6.5 dBFS, with clacks about 7 dB above the bed. Plays only in Now Sleep, keeps going after the countdown, and is silenced by MUTE/wake up/Esc. Tested iterations 117-119 (100%); clack peaks trimmed 5% afterwards for headroom.

## Round 136 (Nov 2026) - DONE
- The Now Sleep train is now much deeper and far away. Rumble lowpass 260 Hz (0.45) plus a sub layer (80 Hz, 0.5) and a 380 Hz rail hum (0.08). Each clack is a low thunk (150 Hz), a deep body (600-800 Hz) and a faint 1.3 kHz tick, with a softer 10 ms attack. Distance comes from a 1800 Hz air lowpass, a slow 40s approach/recede swell (about 3.3 dB), and the clacks only sent to a 1.5s night-air reverb (lowpass 1000 Hz, wet 7). Bus 0.6.
- Measured (iteration 124): centroid about 110 Hz, about -30 dB RMS above 300 Hz (laptop-audible), clack contrast about +3.5 dB, reverb tail about +2.5-3 dB at 0.3s, train peak -7.3 dBFS, master -4 dBFS. Plays only in Now Sleep, continues after the countdown, silenced by MUTE/M/Esc, and fades to silence within 3s on leaving. Tested iterations 120-124.

## Round 137 (Nov 2026) - DONE
- New "Sleep Apnoea" mode (id apnoea): Eigengrau background in a silent room (ambient off). Every 8-22s, a site-made gasp from filtered noise only: a fluttering throat snort, a sharp rushing inhale (900 Hz to 2.6 kHz) and a shaky exhale (apnoeaSounds.js). Inhale about -23 dB RMS, peak -10 dBFS. NHS sleep apnoea link.
- New "RBD" mode (id rbd): Eigengrau background with ambient music. Every 3.5-11s the whole .stage jolts massively (up to about 95px/75px/3.5deg, 900ms decay), visible with Reduce motion on too. NHS link: night terrors and nightmares (closest).
- Both sit after Phosphenes and join the cycle in order. Tested iteration_125 (100%). Afterwards the jolt power was capped at 0.7-1.0 and the snort's oscillator flutter replaced with a gain curve, so the sound is pure noise.

## Round 138 (Nov 2026) - DONE
- Apnoea snoring: 3-6 faint rattling snores about 4.3s apart (about -37 dB RMS, with laptop-audible 600-850 Hz content), then a tense 6-14s total silence, then the gasp, repeating. Still no music.
- RBD thud (rbdSounds.js): every jolt plays a site-made limb-on-bed thud: a 110 Hz thump, a 320 Hz mattress body and a 900 Hz frame knock, about -25 dB above 300 Hz (laptop-audible), peak -9 dBFS.
- Straight stop: wake up/Esc in RBD resets the .stage transform at once.
- Distant horn (trainTrack.js): every 1-3 min in Now Sleep, two long faint blasts of a 311/370/466 Hz minor chord made from noise through narrow resonances, sent through the train's night reverb, just under the clack level (peak 0.7).
- All gated to their own mode and silenced by MUTE/M/Esc. Tested iterations 126-127 (100% after horn/thud level fixes).

## Round 139 (Nov 2026) - DONE
- Now Sleep passing train: every 2-4 min (first 60-90s) the train swells closer over 40s (louder, brighter, drier) then fades back to distance.
- Train volume slider (0-150%, saved) inside Now Sleep sleep panel only; scales rumble, clacks, horn; music untouched. Pass peak capped above 100% to avoid limiter ducking. Tested iteration_128 (100%).

## Round 140 (Nov 2026) - DONE
- Close passes now pan across the stereo field (one ear -> centre at closest -> other ear, random side) via StereoPanner after train volume.
- PassGlow (Now Sleep only): faint warm radial glow from the bottom, 40s ease-in-out in time with each pass, no flashing, pauses on wake/Esc. Tested iteration_129 (100%).

## Round 141 (Nov 2026) - DONE
- Train rebuilt to not sound like hooves: removed hollow 600-800Hz woody knock; clack = low thump + faint tick + metal ring pings (910/1370/1840Hz); even clickety-clack (0, .085, .36, .445s every 2.1s, no jitter); steady 700Hz wheel roll.
- Quieter: base bus 0.6 -> 0.38 (~-25 dB RMS vs -20 before); pass peak BASE+0.3/max(1,vol), wet dip 7->5 so passes still feel closer. Tested iteration_130 (100%).

## Round 142 (Nov 2026) - DONE
- Train speed choice (slower 0.7 / steady 1 / faster 1.4) under the train volume slider in Now Sleep's panel; saved in localStorage sleep-site-train-speed.
- Speed scales the whole clack car pattern evenly (shape unchanged), pass duration 40/rate and pass intervals. Tested iteration_131 (100%).

## Round 143 (Nov 2026) - DONE
- Train removed entirely from Now Sleep (trainTrack.js, TrainVolume.js, PassGlow.js deleted; rumble, clacks, passes, pan, horn, glow, volume/speed controls gone). Saved train settings unused.
- Now Sleep keeps stars, music, countdown; countdown end silences all sound. Tested iteration_132 (100%).

## Round 144 (Nov 2026) - DONE
- Eyelid Hallucinations now detailed religious art only: 8 original generated paintings (/public/eyelid/rel1-8.jpg: icon, altarpiece, fresco, manuscript, cathedral, glass, mosaic, procession); horror scenes and site-drawn scenes removed.
- Cover-cropped full screen, saturate 50% / brightness 45%, 1.8s hold + 0.6s blend, grain + vignette. Tested iteration_133 (100%); manuscript image regenerated afterwards to look clearly holy with no fake text.

## Round 145 (Nov 2026) - DONE
- Eyelid Hallucinations: 20 original religious paintings (rel1-20). New 12 evenly mixed: saints/stern faces (madonna, bishops, hermit, ecstasy), angels/many-eyed (night-angel, angel-choir, seraphim, archangel), cathedrals/candles/glass (candle-nave, cloister, saints-glass, tomb). All free of made-up writing/horror after regenerations.
- Loading: images resized 1152w q60 (~2.9MB), fetched one at a time from the start painting; quiet warm-up 3s after load; fade-in from black; slot painting fixed per slot (no hard cuts). Tested iterations 134-136 (final 100%).

## Round 146 (Nov 2026) - DONE
- Eyelid Hallucinations: new painting every 10s (HOLD 9400 + FADE 600 blend). Verified via browser sampling (slot changes every ~10s).

## Round 147 (Nov 2026) - DONE
- Eyelid Hallucinations: Dreamy Blend (6.5s hold + 3.5s cosine melt = 10s), Slow Drift (zoom 1.12 -> 1.26 eased over each painting's life, no jump-back if a painting is held over), Whispered Choir (eyelidChoir.js: 4 formant-filtered saw voices, vibrato, slow minor chord glides every 9s, lowpass + 4s reverb, ~20-30 dB under music; off in other modes and during SLEEP). Tested iteration_137 (100%).

## Round 148 (Nov 2026) - DONE
- Removed "Why I built sleep site" footer link, its "I still have sleepless patience" dialog (SleepStory.js), the random close sound (noise.js) and related CSS. Rest of bottom row unchanged.

## Round 149 (Nov 2026) - VERIFIED (no code change)
- GA4 G-WBPD43XXSK confirmed on the page: gtag/js loader + consent default + config line in public/index.html (REACT_APP_GA_ID). page_view hits sent (gcs=G100 cookieless before accept, G101 after accepting cookies). Pasted gtm.js snippet not used (wrong loader, no config).

## Round 150 (Nov 2026) - DONE
- GA select_mode event {mode_id, mode_name} on every mode change after load (list picks, cycle, Now Sleep); prev-id ref (StrictMode-safe); Consent Mode respects cookie choice (G100 denied / G101 granted).
- SEO: title "Eigengrau"; description (meta/og/twitter/JSON-LD/manifest/noscript) = user's new text "An interactive web experience exploring insomnia, sleep paralysis, hypnagogic hallucinations and exploding head syndrome. Can't sleep? You're not alone."; robots meta, runtime canonical + og:url, og/twitter image 1200x630, summary_large_image, favicon + PWA icons, WebSite JSON-LD, lang en-GB, robots.txt, sr-only h1. Tested iteration_138 (95%; StrictMode double-fire fixed after).

## Round 151 (Nov 2026) - DONE
- public/sitemap.xml for https://eigengrau.life/; robots.txt points to it.
- GA mode_time event {mode_id, mode_name, seconds, value} on leaving a mode, on stop (Esc/wake) and on page hide; paused while stopped (START screen not counted).
- START check: real ~1s gap after load (button gated by 500ms autoplay check) fixed — button renders immediately; auto-start when audio allowed kept (Round 95). Tested iterations 139-140 (100%). Live site needs redeploy for sitemap/robots.

## Round 152 (Nov 2026) - DONE
- "about" link in footer bottom row (hides with controls on idle). Click surfaces the exact about copy centred (portal, fixed): 2.5s blur-fade in, 10s hold, 2.5s fade out; email is a mailto link. Tested iteration_141 (100%).

## Round 153 (Nov 2026) - DONE
- About copy typo fix: "Eigengrau as a quiet" -> "Eigengrau is a quiet".

## Round 154 (Nov 2026) - DONE
- Sleep Apnoea: softer, quieter female-like snore (bandpass 480-620 + 1150-1400Hz, light fast flutter; ~5-6 dB quieter than before, centroid ~340 -> ~980Hz). Gasp faster/more desperate: quick throat catch, two fast gulps (~0.29s + 0.24s), three short panting breaths. Pattern unchanged. Tested iteration_142 (100%); snore nudged +4 dB after test so it stays audible on laptops.

## Round 155 (Nov 2026) - DONE
- A key surfaces the about text (same as the link, works with controls hidden) via "about:show" event; 600ms wait cancelled by any next key so typing "acid" (or "memory" for M) doesn't trigger it.

## Round 156 (Nov 2026) - DONE (with course correction)
- Gasp is one single huge inhale (no second gulp/panting).
- Course correction ("sounds like sandpaper"): new breathSynth.js source-filter voice model (glottal flow derivative + pink breath noise with turbulence, unity-gain formant resonators, high-pass, normalised). Snore = breathy female soft-palate flutter (f0 48-66, nasal formants) + soft exhale; gasp = throat creak then voiced ingressive inhale (f0 340->480) with vowel formants + wide air bands, 7Hz shake. Varied each breath. ~8ms render. Peaks: snore 0.05, gasp 0.45.
- External listening checks: female yes, breathy (not buzz), gasp = air rushing in, no sandpaper; humanness snore 6/10, gasp 5/10. Tested iterations 143-145; final tweaks (brighter/breathier snore, more air in gasp, gasp 0.45) not re-run by testing agent.

## Round 157 (Nov 2026) - DONE
- About copy: added "This is a dark, dreamlike interactive space that turns the strange experiences of sleeplessness into something to explore." just before the email line (user's choice). Timing unchanged.

## Round 158 (Nov 2026) - DONE
- Gasp only: synthesis still read as sandpaper-ish, so (user-approved fallback) gasp now plays a real CC0 recording: public/sounds/gasp-cc0.wav (Woven SFX "female-gasp", CC0 1.0; LICENSES.txt). Processed: notches at ~1.5/1.55 kHz (track playbackRate) to remove its squeak, +5dB air shelf, abrupt stop at 0.2s; peak ~-8 dBFS. Synth noise-only inhale (no voice) as fallback. Snore unchanged. Tested iterations 146-147 (tonal share 68% -> ~18%; notch direction fixed + deeper cut after).

## Round 159 (Nov 2026) - DONE
- About copy: "and a realisation" -> "and a comfort, such that you are not alone". Shows 20s (2.5s in + 20s + 2.5s out) for link and A key.
- "about" moved into bottom-right button row after MUTE, styled as AudioToggle (Info icon, on while showing); fits on phones (wraps beside mute).

## Round 160 (Nov 2026) - DONE
- Gasp recording replaced: public/sounds/gasp-inhale.wav = one inhale from Freesound #535243 "female sharp inhale sounds" by marythewitch (CC0), granular-stretched (pitch unchanged) and tail lifted so it's audible ~1.4-1.5s; played straight (no notch/cut). Old Woven file removed. LICENSES.txt updated.
- Snore and gasp fully separated: gasp now lives only in src/apnoeaGasp.js (own loader, own air-noise fallback); breathSynth.js is snore-only (gaspParams removed); snore code untouched.
- Tested iteration_148 (100% functional; audible-length note fixed after by lifting tail). External listening check: natural single female inhale ~1.5s, no vowel/note, 9/10.

## Round 161 (Nov 2026) - DONE
- Sleep Apnoea gasp echo: ~1 in 4 gasps (window.__gaspEchoChance ?? 0.25) routed through the site's maybeEcho (echo + soft reverb; maybeEcho now takes an optional chance, default 0.5 unchanged elsewhere). Snore stays dry and untouched. Tested iteration_149 (100%: 22% echo rate over 99 gasps, peak -8 dBFS).
- About timing: course correction — stays 20s (2.5s in + 20s + 2.5s out) for button and A key; the 13s change was reverted.

## Round 162 (Nov 2026) - DONE
- Gasp recording locked (approved) like the snore.
- Sleep Apnoea plays the ambient music again (removed from silent list), steady (no dip before gasp); snore/gasp/echo unchanged on top.
- Eigengrau background darker (v = 3 + breathe*0.6 + rand*6, was 7 + breathe + rand*9; sparks dimmer) — shared by Insomnia, Sleep Apnoea, RBD.
- START / wake up moved top-left under "full screen"; "full screen" restyled as the same pill button. Desktop fs 32px/40px, wake 74px; phone fs 16px, wake 54px; both above the sleepless modes list. Idle hiding unchanged (START stays while stopped).
- About stays 20s (course correction of Round 161).
- Post-test (iteration_150, 97%): full screen pill now uses the wake button's type style (lowercase, 0.05em), is-bright backgrounds matched, wake tooltip wraps within the viewport on phones (fixed 360px clipping).

## Round 163 (Nov 2026) - DONE
- Phones (<=640px): sleepless modes list moved up to top 92px, 8px under the wake button (same gap as full screen -> wake); no overlap stopped or running at 360/390/640. Desktop unchanged.

## Round 164 (Nov 2026) - DONE
- Gasp Variety: two more inhales from the same CC0 recording (Freesound #535243, onsets 9.07s / 13.69s), prepared identically (granular stretch, tail lift, ~1.54s): public/sounds/gasp-inhale-2.wav, -3.wav. apnoeaGasp.js picks one of three at random per awakening (no back-to-back repeat); ~1 in 4 echo unchanged. Approved gasp-inhale.wav and snore untouched.
- Exploding Head Syndrome: removed "siren" and "buzz" (horn-like) from EHS list; all other sounds stay. Hypnagogic unchanged.
- Tested iteration_151 (100%).

## Round 165 (Nov 2026) - DONE
- Exploding Head Syndrome flash: now mostly white (faint warm tint, orange removed) and only ~half the booms flash (window.__headFlashChance ?? 0.5); booms without flash still play; 1.2s min gap (<=3/s), full-screen flash and shake kept. Hypnagogic glow unchanged.
- Wake-up button: square stop icon removed (text only); START keeps its play icon.

## Round 166 (Nov 2026) - DONE
- Hypnagogic Hallucinations: siren and buzz removed from QUIET list; siren/buzz sound definitions deleted entirely, so no mode can play them. Fizz (electric fuzz), bangs, slams, knocks, footsteps, shake and sunrise glow kept.
- Horn audit of other modes: no other horn-like effects; hidden acid modes' saw synths are rave music (acid bass / hoover) and left as is.

## Round 167 (Nov 2026) - DONE
- Exploding Head Syndrome now only TNT blasts (site-made: supersonic crack, sub punch 60->26Hz, roaring body, debris crackle, rolling rumble, outdoor reverb) every 60-90s (first one 8-15s in); silence + ambient music between, music ducks after each blast. All other EHS sounds removed. Each blast = white strong flash + shake (MIN_GAP keeps <=3/s); inside the compressor/limiter. window.__tntSpeed for tests. Hypnagogic unchanged.
- User choice: true silence in EHS — no ambient music, no hum (useAmbientBeat(!silent)); music returns on leaving the mode.
- Post-test fixes (iteration_154): TNT crack routed past the EHS compressor (still master limiter) and body/sub start 15ms after it, so it opens with a crack; rolling rumble lengthened (4 layers to ~5s, voice life 6.5s) for a ~3-4s tail; shake transform cleared while stopped (useCanvasEffect).

## Round 168 (Nov 2026) - DONE
- About text top edge now 20% down the screen (padding-top 20vh, centred horizontally); short screens use max(20vh, 118px) so it never covers the top-left buttons (incl. landscape phones). Text/timing/fades unchanged.

## Round 169 (Nov 2026) - DONE
- "cycle" control moved from the bottom-right row to the bottom-left title stack, directly under Now Sleep (above the visitor counter); label now exactly "cycle modes". Same ON/OFF + minutes slider; slider panel opens to the right of the button so it never covers Now Sleep, the counter or other buttons (desktop + phones 360/390). Hides with the HUD after 3s idle.
- Short landscape fix (iteration_156): at max-height 460px the title stack lays out in a row, the mode list gets max-height from measured --nav-top/--foot-h (Stage ResizeObserver) and scrolls, so it never covers the footer; cookie note moves top-right there.

## Round 170 (Nov 2026) - DONE
- Nocturnal Pruritus bugs twice as big (r 0.8-2.2 -> 1.6-4.4), same count/motion/sounds.
- Parasomnia: random fall (world rushes up 1.3s, hard catch) and trip (pitch forward ~9deg/9%h in 0.22s, damped stumble) every 8-20s (first 6-12s; window.__paraSpeed, __parasomniaEvent/__parasomniaEvents), layered on the constant shake; canvas scaled 1.06 so no edges show; no light changes; ignores reduce-motion; wake/Esc clear transform.
- Post-test (iteration_158, 90%): Parasomnia scale now computed per frame from translate + rotation so the canvas always covers the screen (no navy edge in falls/trips; browser check 0 exposed corners). Pruritus respawn margin 10px.

## Round 171 (Nov 2026) - DONE
- Exploding Head Syndrome: ambient music back (replaces Round 167 true silence; hum still off), steady — no duck after blasts. TNT blasts still every 60-90s; one extra silent white flash (no sound, no shake) ~halfway (42-58%) between blasts, so flashes double. MIN_GAP keeps <=3/s.
- Tested iteration_159 (100%). Cosmetic fix after: HUM button shows OFF and is disabled in modes where hum is suppressed (EHS, Hypnagogic, Paralysis etc.); the saved hum choice returns when leaving.

## Round 172 (Nov 2026) - DONE
- Eyelid Hallucinations: 10 more original paintings (rel21-30: elder-saint, veiled-saint, pilgrims, eyed-cherub, lily-angel, angel-ring, rose-window, lantern-glass, votive-altar, candle-procession), 1152w q60, same queue loading; 30 total. rel25 regenerated (first had a frame/wall).
- Second "about" button top-left above "full screen" (AboutCorner, pill style); bottom-row about stays. About text now a single AboutText portal; both buttons + A key share "about:show"/"about:state" (same on state).
- START / wake up moved under the last mode: ModeList has a .wake-slot placeholder; Stage measures it (ResizeObserver + nav scroll) into --wake-top/--wake-left, the fixed button sits over it (stays above the stopped screen). NHS link below it. Top-left: about 32px / full screen 74px (phones 16 / 54).
- Retest fixes (iteration_160): the mode list's own ul now scrolls (max-height = 100vh - nav-top - foot-h - 7.5rem), so the wake button and NHS link always stay visible and clear of Now Sleep. Short landscape (height <= 460, width >= 600): the modes nav (with wake under it) moves to the top right, and the cookie note sits between the top-left buttons and the nav. rel22 top glyphs and rel21 side frame strips cropped out.
- iteration_161 follow-ups: is-bright --modes-extra 8.2rem (nav panel clears the title-stack at 1366x768/1280x720); in narrow short landscape (600-819px wide, height <= 460) the visitor count is hidden so the top-right nav never covers it.

## Round 173 (Nov 2026) - DONE
- ambientBeat.js: two new site-made soundtracks, "lullaby" (warm F-major drone, soft pads, slow music-box notes) and "machinery" (low sawtooth hum through a 170Hz lowpass, cold cluster pads, more night air, distant metal ticks and high whine glides). Rotation: apollo -> lullaby -> machinery -> apollo (one step darker each return, down to abyss) every HOLD 210 + BLEND 50 s, with a 50 s crossfade. The heartbeat swells run in every soundtrack; the bus/LEVEL/limiter, duck, mute and stop are unchanged. Test hooks: window.__ambientTrack, __ambientVariation, __ambientVarScale.
- iteration_162 follow-ups: machinery raised about 4 dB (drone 0.27, pads 0.085, wind 0.13) to sit level with apollo/lullaby; a fading voice stops scheduling once silent and no longer writes __swellAt, so only one heartbeat pulse leads after each blend. ambientDuck remains unused (Round 171: keep the music steady on blasts).

## Round 174 (Nov 2026) - DONE
- Both about buttons now read "about eigengrau" (About.js). Full screen moved out of the top-left: it is fixed at var(--wake-top)+2.55rem (phone +2.4rem), --wake-left, so it sits under START / wake up; wake-slot height 4.6rem reserves room for both, with the NHS link below. On phones the fs button z-index is 10000 so it sits above the modes panel (not while sleeping). The top-left now has only about eigengrau.
- iteration_163 fixes: Stage set() measures the nav's non-list height into --modes-rest, and the ul max-height uses it (no more magic reserve), so NHS/full screen never reach Now Sleep. Short landscape: cookie note at the top, left 13rem (past the wider about button); bottom chips wrap with nowrap labels; title-stack capped to clear the top-right nav at width >= 820; bright nav top 0.4rem.
- iteration_164 fix: short landscape hides the "sleepless modes" heading and trims the bright nav padding, so the nav and NHS link end above the bottom chips (740x360 and 844x390 with phosphenes + acid). Chips hidden under the centred "acid techno radio" reveal card while it shows is a pre-existing issue.

## Round 175 (Nov 2026) - DONE
- Deeper Apollo: a 6th Apollo version "nadir" after abyss (bar 9 s, drone 18.35/27.5/36.71 Hz, padCut 280, lower chords). The rotation's Apollo turns step apollo > re-entry > lunar > deep field > abyss > nadir and then stay on nadir; lullaby/machinery and the 260 s blend are unchanged.
- Removed every acidtechnoradio.dance link and mention: the "acid techno radio" card (SecretLink), the AFX "acid raid" button, the footer "acid raid" link, the invisible yellow bottom strip, the 303 chip's new-tab open, and ACID_RAID_URL in config.js, plus their CSS. Kept AFX/Mayday, the 303 sounds, typing "acid" (which reveals the modes and plays the rave flash) and the logo taps. (Older PRD lines above that mention the acid site are historical.)

## Round 176 (Nov 2026) - DONE
- The music now morphs on a per-soundtrack timer (TURN): every Apollo version (apollo down to nadir) plays 300 s, lullaby and machinery 120 s each, and each blend is 40 s (BLEND, inside those times). This replaced the fixed 210 + 50 s interval with a setTimeout chain; if the audio is suspended it retries after 5 s. The rotation order, nadir clamp, swells, mute/stop and silent modes are unchanged.

## Round 177 (Nov 2026) - DONE
- About text: "and a comfort, such that you are not alone" now reads "and a comfort zone, such that you are not alone" (About.js); the rest is unchanged.

## Round 178 (Nov 2026) - DONE
- New "Sleepwalking" mode (sleepwalking.js): pale night-mist wisps and soft dim motes, all creeping left to right very slowly (about 2-10 px/s, with a slow vertical sway and no flashing). It comes after RBD in EFFECTS (so in the list above Now Sleep and in the cycle) with NHS link https://www.nhs.uk/conditions/sleepwalking/. Ambient plays as in other modes.
- iteration_166 follow-up: ModeList scrolls the active item into view (block nearest, again after 250 ms once the list height settles), so Sleepwalking/RBD stay visible on short screens where the list scrolls.

## Round 179 (Nov 2026) - DONE
- About text replaced with exactly: "Eigengrau is a quiet, atmospheric experience for those who can't sleep. This is a dark, dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore." followed by "Email noisyboiler@googlemail.com for more information." with the email as a mailto link (about-email-link), per the user's follow-up. Timing, fade, placement, both buttons and the A key are unchanged.

## Round 180 (Nov 2026) - DONE
- Both about buttons now read "eigengrau" (top-left about-top-button, and the bottom-row about-link, which shows in capitals). Behaviour is unchanged.

## Round 181 (Nov 2026) - DONE
- The wake button now reads exactly "wake up" (START unchanged).
- Waking (button or Esc) still freezes everything (main AudioContext suspended), then wakeTune.js plays a gentle site-made tune on its own AudioContext. It has warm electric-piano chords with tremolo, a soft bass and a sparse melody at 72 bpm in a D-major-ish loop, fading in over 8 s to 0.22, through its own limiter and a mute gain. Mute follows setMuted through audio.js muteHooks (MUTE and M work).
- A small "listen to Lemon Jelly - Soft" link (soft-youtube-link) opens https://www.youtube.com/results?search_query=lemon+jelly+soft in a new tab. It sits beside START (--wake-w measured); in short landscape it sits under full screen. It only shows after a wake, not on a fresh visit. START stops the tune (ctx.close), hides the link and starts again in Eigengrau.
- iteration_167 fixes: soft-link fade-in runs while stopped (the tester's `.is-stopped .soft-link { animation-play-state: running !important }`); tune LEVEL 0.22 -> 0.85 plus a soft held sine pad under each chord, so it never drops away; a small "mute"/"unmute" button (wake-mute-button) sits beside the link, because the bottom MUTE chip is under the frozen screen (it toggles the same global mute, and M still works).
- User change: the "listen to Lemon Jelly - Soft" link is removed (no YouTube link anywhere). The "wake up" label, the site-made wake tune and the small "mute"/"unmute" button beside START while woken (same .soft-link position) stay.

## Round 182 (Nov 2026) - DONE
- New "good morning" mode (morning.js, id "morning", MORNING_MODES): a warm sky that brightens smoothly over its first seconds, a rising sun glow, softly swaying light beams and floating gold motes, with no flashing. It uses is-bright panels. The Round 181 wake tune (wakeTune.js) is its sound, so it has no ambient or hum.
- One side at a time: "wake up" / Esc (when on the sleepless side) switches to good morning with a 7 s fade up from dark (.morning-fade). It hides the sleepless list and wake up (.is-morning) and shows the right-hand "morning modes" list (MorningList, morning-list) with "good morning" and a "sleep" button (morning-sleep-button). "sleep" fades back to Eigengrau and brings back the sleepless list and wake up. Full screen moves under the top-left button on the morning side. The wake button no longer freezes; START only shows on a fresh visit. Rotation skips morning.
- Positions: desktop right-middle; phone top-right (92px); short landscape top-right.

## Round 183 (Nov 2026) - DONE
- Cookie note removed (CookieNote.js deleted). index.html no longer sets Consent Mode, so gtag config G-WBPD43XXSK (REACT_APP_GA_ID) sends full page views/events for every visitor from the start; select_mode / mode-time events are unchanged.
- iteration_169 fixes: rotation pauses while on the morning side (and the cycle-modes control is hidden there, since it would jump to Eigengrau with no fade); the sleep countdown panel moves to the free left side on the morning side (phone: top 220px) so it never overlaps the morning list; good morning tops out a little softer (sky lightness -10, sun core 0.8).
- iteration_170 fix: on the morning side the sleep panel sits at top 220px on phones (below the morning list) and at top 6.9rem under full screen in short landscape, with its controls opening to the right. Checked at 360x740, 390x844, 844x390 and 740x360 with the controls open and closed.

## Round 184 (Nov 2026) - DONE
- sunSync.js: a "sun sync" chip (sun-sync-button) in the bottom row (all other chips stay). When on, a timezone picker (sun-zone-select) shows 23 zones, each mapped to a representative city's lat/lng, with United Kingdom/London as the default. Sunrise and sunset come from the standard sunrise equation (checked for London, Tokyo and LA). The sync applies the matching side once when turned on or at START (day = good morning, night = Eigengrau), then fades over on its own only when sunrise or sunset passes (checked every 30 s), so wake up and sleep still work by hand. Uses the same goSide fade. Off by default; on/off and zone are remembered in localStorage (eigengrau-sun-sync, eigengrau-sun-zone). Test hooks: window.__sun, __sunShift (ms offset), __sunTick (interval ms). The chip title shows today's sunrise and sunset.
- iteration_171 fixes: .sun-zone no longer forces pointer-events: auto, so the hidden select can't be tapped while idle; picking a new zone re-applies that zone's side once (last state resets on zone change), and after that only sunrise/sunset switch sides.

## Round 185 (Nov 2026) - DONE
- Full screen moved to the top-right corner (desktop top 32px / right 40px, phone 16px / 20px), in the same pill style, on both sides; it hides with idle. The wake-slot is back to 2rem (only wake up under the list). On short landscape the right-hand lists (sleepless and morning) start at 4.5rem, below full screen.

## Round 186 (Nov 2026) - DONE
- Your Own Location: the sun-zone select gains "my location" (value "here"). It asks for navigator.geolocation; on success it saves lat/lng (eigengrau-sun-here) and uses them for sunrise and sunset, with the device timezone for display. On denial or no support it shows "location unavailable" for 4 s (sun-location-note) and keeps the previous zone.
- Second morning mode "still water" (stillwater.js): a sky over a still horizon at 60% height, a sun rising slowly from the horizon over about 60 s, and its path on the water as softly swaying streaks, with no flashing. Its sound is useBirdSounds (birdSounds.js): site-made sine-sweep chirps (4 call types, 3 panned birds, every 0.9-3.8 s) and a faint low lapping of filtered noise, fading in over 6 s on the main audio chain (mute/stop apply). Morning modes have no ambient; the wake tune is only for good morning. MORNING_MODES = morning, stillwater; rotation skips both.
- Moon Phase Sync: a "moon sync" chip (moon-sync-button, remembered as eigengrau-moon-sync). moon.js works out the real phase from the 2000-01-06 new moon and the 29.53 d cycle. On the sleepless side a still dark veil (moon-veil) deepens up to 45% at new moon and none at full moon, with a 6 s transition. The title shows the phase name and % lit. Hooks: window.__moon, __moonShift.
- Dawn Countdown: when sun sync is on, the sleepless side shows "sunrise in Xh Ym" (dawn-countdown) dimly at the top centre, updated every 20 s from the next sunrise for the chosen zone or location.
- iteration_172 follow-ups: the dawn countdown updates every 5 s (no more 1 min drift) and hides with the controls when idle; on phones the location note wraps onto its own line (no overflow at 360px); the first moon phase honours __moonShift.

## Round 187 (Nov 2026) - DONE
- About text: the email sentence and its link are removed (it ends "...not to be afraid of anymore.").
- Legal.js: a "legal & privacy" link (legal-link) under the visitor count opens a scrollable panel (legal-panel; closes with the close button, a backdrop click or Esc, and Esc there doesn't wake up, via window.__legalOpen). Sections: who runs the site (UK, contact noisyboiler@googlemail.com as a mailto, legal-email-link), not medical advice (GP/NHS, 999/111), light and sound (flashes at most 3/s, photosensitivity), privacy under UK GDPR/DPA 2018 (Google Analytics G-WBPD43XXSK and _ga cookies, legitimate interests, 14 months, opt-out add-on; optional Google sign-in name/email/picture and the session_token cookie; Stripe donations with no card data kept; browser-only settings; anonymous visitor count; no ad cookies, no selling; rights and the ICO), content (site-made, with CC0 recordings), last updated Nov 2026.
- Note for the owner: running GA cookies without consent is a UK PECR risk (analytics cookies usually need opt-in). This was the user's choice in Round 183.

## Round 188 (Nov 2026) - DONE
- Guide.js: a "guided night" pill (guide-button) in the title-stack under cycle modes (hidden on the morning side). It opens an intro panel (guide-panel) describing an ~18 min journey: Eigengrau > Insomnia > Eyelid Hallucinations > Sleepwalking > good morning > still water, 3 min each, each fading into the next with goSide. There is an optional "donate to The Sleep Society" link (guide-donate-link, https://www.sleepsociety.org.uk/, new tab) and "start guided night" (guide-start-button); the donation isn't required.
- While running, a status pill (guide-status: "guided night · n of 6 · mode") has an "end" button. Picking any mode, wake up or sleep ends the guide; it turns off cycle modes when it starts; it ends after still water. A gtag guided_night_start event is sent. Hooks: window.__guide (step) and __guideScale. Esc closes the intro panel without waking.
- iteration_173 fixes: in short landscape (600px wide and up) the title-stack is capped to clear the right-hand list, so the guide status/end button is never under the mode list (checked clickable at 640x360, 740x360 and 844x390); the guide steps show numbers.

## Round 189 (Nov 2026) - DONE
- CharityFooter.js: a dedicated charity footer (charity-footer) runs along the very bottom on both sides: "CHARITIES" then The Sleep Charity (https://thesleepcharity.org.uk/), Mind (https://www.mind.org.uk/), Sleep Action (https://sleepaction.org/) and The Sleep Society (https://www.sleepsociety.org.uk/), each opening in a new tab. It sits under the chips with no overlap at all sizes, wraps onto 2 lines on phones, and hides when idle or sleeping. To add more charities, extend CHARITIES.
- The morning-list "sleep" button now reads "try and sleep again" (the SLEEP timer chip is unchanged).
- Short landscape: the wake up tooltip is right-aligned and wraps so it stays on screen.

## Round 190 (Nov 2026) - DONE
- drift.js: a "drift" chip (drift-button) in the bottom row. When on (and not stopped or in SLEEP), the navigation groups wander slowly around the screen on their own slow sine paths (periods of about 38-93 s, a 6 s ease-in), always kept inside the viewport with an 8px margin. Groups: the sleepless list together with wake up, the morning list, the eigengrau/about corner, full screen, the whole bottom footer, and the charity footer. A fixed "stop drifting" button (drift-stop-button, top centre, z 10002) and the chip stop it; everything glides home over 1.6 s. Idle hiding is paused while drifting, so the movement stays visible. It uses the CSS translate property, so it doesn't fight existing transforms. Hooks: window.__drift (offsets) and __driftScale (speed).
- iteration_175 fixes: the drift is now a steady glide (SPEED 14 px/s) on a slowly turning heading that eases up from rest over 5 s and turns back softly at the edges, so nothing jumps or sweeps. Stage set() measures resting positions without the drift translate (wake up stays with the list after a resize mid-drift) and re-measures 1.75 s after stopping.
- The charity footer strip is pointer-events none (only its links take taps), so it can't block chips while drifting.

## Round 191 (Nov 2026) - DONE
- Drip mode, global and for signed-in visitors. Backend drip.py: GET/PUT /api/drip (current_user from the existing Google session) stores {sound tap|gutter|cave|rain, interval 0.5-20 s, variation 0-1, volume 0.1-1} in db.drip_settings by user_id; it returns defaults when nothing is saved, 401 when signed out and 422 when invalid.
- Frontend: a "drip" chip (drip-button) in the bottom row opens a drip panel (drip-panel). Signed out, it shows a sign-in prompt and a "sign in with Google" button (drip-login-button). Signed in, it offers 4 site-made drop sounds (drip-sound-*), sliders for time between drops (drip-interval), rhythm steady/gentle/loose (drip-variation) and volume (drip-volume), and start/stop (drip-play-button). Changes autosave (600 ms debounce, drip-saved-state).
- drip.js useDrip plays resonant sine "plinks" (a rising pitch and a tiny click) on the main chain over any mode and both sides, so MUTE/M apply; it pauses while stopped. The cave sound gets a long dark echo; rain plays 1-3 drops. Hooks: window.__drips, __dripOn, __dripScale. Test user: test_drip_session_token.
- iteration_177: all backend/frontend tests passed; the redundant PUT right after loading is skipped (fromServer ref). Test session test_drip_session_token is in test_credentials.md.

## Round 192 (Nov 2026) - DONE
- The morning-list button reads "sleep" again (it was "try and sleep again"); it still fades back to Eigengrau.

## Round 193 (Nov 2026) - DONE
- The guided night intro now offers all four charities from CHARITIES (The Sleep Charity, Mind, Sleep Action, The Sleep Society) as optional new-tab links (guide-charity-*-link), replacing the single Sleep Society donate link; start guided night is unchanged.

## Round 194 (Nov 2026) - DONE
- Charity spotlight: the charity footer shows one charity per visit (it rotates in order through a localStorage counter, eigengrau-charity-visit) with a kind line about their work (charity-spotlight-line), still linking to their own site. The lines were checked against each charity's own description; The Sleep Society (British Sleep Society) is described as promoting research and education. The guided night panel still lists all four.
- The spotlight wraps up to 3 lines on phones, so Stage measures its height (--cf-h) and, on phones and short landscape, the bottom row sits just above it (no overlap at 360x740, 390x844, 740x360, 844x390; desktop unchanged).

## Round 195 (Nov 2026) - DONE
- The wake button now reads "wake" (it was "wake up"); behaviour and Esc are unchanged.

## Round 196 (Nov 2026) - DONE
- The "cycle modes" chip now reads "dream" (Rotate.js label only; cycling is unchanged).

## Round 197 (Nov 2026) - DONE
- "Now Sleep" now reads "sleep" (milkyway name "Sleep"), so the footer reads sleep, dream, wake. It keeps its big orange title style, with a title tooltip "sleep: drift off into the night sky (not the SLEEP timer)", so it's distinct from the small SLEEP timer chip.
- Moon in the sky (moon.js MoonInSky): when moon sync is on, Eigengrau shows a faint SVG moon (sky-moon, opacity 0.4, top right desktop / under the list on phones / middle on short landscape). It shows tonight's real phase, lit side right while waxing and left while waning (UK view), with an elliptical terminator and a faint earthshine disc.
- Drip fade-out: a new fade_after setting (0/30/60) in the drip model (backend Literal) and the panel ("fade to silence": never / after 30 min / after 60 min, drip-fade-*). Over the last 5 minutes before the chosen time, the drip bus ramps linearly to 0, then drip turns itself off (chip OFF). It restarts its timer when the choice changes. Hooks: window.__dripFading, and __dripScale scales the timers.
- iteration_198: all passed (backend 24/24). Polish: the moon is fainter (opacity 0.3, fill 0.62), and the sleep link has aria-label 'sleep: the Milky Way sleep mode'.

## Round 198 (Nov 2026) - DONE
- Less clutter: the footer now shows only sleep (link), dream (cycle chip), a small quiet "more" button (more-button) and, while running, the guided-night status (GuideStatus). The SLEEP timer, HUM, the eigengrau/about chip, sun sync + zone select, moon sync, drift, drip, the 303 chip (when unlocked), the guided night button, the charity spotlight (inline), the visitor count and legal & privacy all live in the "more" panel (More.js MoreMenu, more-panel). It is always mounted, so panel state is kept, and it opens above the button (short landscape: fixed at the top-left, scrolls). It closes on Esc (without waking, via window.__moreOpen guarded in SafetyStop), on an outside click (but not clicks inside the legal/guide/drip modals) and on the button. While open, idle hiding pauses and the footer rises above the lists (.is-more).
- MUTE stays on screen at the bottom right, as a safety control that must silence everything at once (the M key still works). Wake stays under the list; eigengrau (about) and full screen stay in the top corners.
- Moon tooltip fix: the phase name now comes from how lit and waxing the moon is (new <3%, full >97%, quarter 40-60%, crescent <40%, gibbous otherwise), so it always matches the % lit.
- iteration_199 fixes: a counter of open panels (window.__modals, inc/dec in the Legal/Guide/Drip effects) replaces the fragile __legalOpen flag, and DripPanel's onClose goes through a ref, so Esc in the drip panel closes only that panel even after re-renders. Short landscape morning/bright: the title-stack blur is dropped while the menu is open, so the fixed panel opens on screen (12-298 at 844x390). Desktop: the panel opens beside the list (left 18rem) so wake stays clickable. The morning side has no empty title-stack box. The moon % is clamped so it never contradicts new/full.

## Round 199 (Nov 2026) - DONE
- Eigengrau starts instantly on open: no START screen. Visuals run straight away; sound unlocks on the first tap, click or key (including Esc or a control). Tested in iteration_200: all checks passed.

## Round 200 (Nov 2026) - DONE
- Removed "dark," from the about text: "This is a dreamlike interactive space..."

## Round 201 (Dec 2026) - DONE
- Seven new morning modes after good morning/still water: Hypnopompia, Sleep Inertia, Dawn Chorus, Open Window, Kettle, Morning Walk, You Made It (morningModes.js visuals, morningSounds.js site-made sound via useMorningSounds). Dawn Chorus adds a voice ~every 9s after 6s of silence; sky lifts with window.__chorusVoices. You Made It shows a DOM kind line (made-it-line). Morning list scrolls and keeps the active item in view; short landscape list kept clear of MUTE. iteration_201 passed apart from the MUTE overlap and line placement, both fixed and checked by screenshot.

## Round 202 (Dec 2026) - DONE
- Replaced every visible "can't" with "cannot"/"Cannot" (about text, meta/OG/Twitter/JSON-LD descriptions, noscript, manifest).

## Round 203 (Dec 2026) - DONE (guided-night reorder WAITING on owner)
- Morning dream: useRotate({morning:true}) cycles only morning modes, own interval key sleep-site-morning-rotate-mins, pauses on the night side and while a panel/form is open; shown as "morning dream" on the morning side.
- Your own kind line (KindLine.js): visitors write a line (max 140) kept in localStorage sleep-site-kind-line and shown in You Made It next time; "use the original" restores the default. Bottom-left controls step aside while writing. iteration_203 passed apart from layout overlaps, fixed and checked with elementFromPoint/screenshots.

## Round 204 (Dec 2026) - DONE
- dream / morning dream moved into .top-left-row beside the eigengrau button (top left); its panel opens below. Phones hide the chip icon/LED (and on/off badge at <=380px) so it clears full screen.

## Round 205 (Dec 2026) - DONE
- Top-right "full screen" button label is now "experience" (both states; aria-pressed/data-on show full screen state; still toggles full screen). Round 206 not started.

## Round 207 (Dec 2026) - DONE
- "awake" (Awake.js) bottom-right mirrors "sleep": visitor sets 1-60 min (default 10, localStorage sleep-site-awake-mins); master out gain rises 0.03 -> 1 over that time. Disabled/stopped while SLEEP fade runs; MUTE stays on screen. A slider change mid-rise applies to the next rise. iteration_204 passed.

## Round 208 (Dec 2026) - DONE
- Only sleep (bottom-left), awake (bottom-right) and more are on screen. The more panel holds eigengrau/dream/experience/MUTE (more-top), the sleepless/morning modes list + wake (more-modes), guided status, dawn note, SLEEP panel, drift stop and the earlier chips; the old About chip is removed (duplicate of eigengrau). M mutes, Esc wakes (closes more first if open). Drift moves only sleep/awake/more (the panel follows its button). Phones: the panel opens from the top and ends above the sleep word. iteration_208 passed; the phone overlap is fixed and checked with screenshots.

## Round 209 (Dec 2026) - DONE
- One button per corner, every visit: more (top-left, panel opens downward), wake (top-right; on the morning side the "sleep" back button sits there), sleep (bottom-left), awake (bottom-right). The about text fades the You Made It kind line out while it shows. Drift moves the four corners. iteration_209 passed; the 844x390 panel overlap with the sleep word is fixed. Corner pills and the awake timer have darker backing on bright skies.

## Round 210 (Dec 2026) - DONE
- Bottom-right "awake" button relabelled "wake" (same behaviour, testids unchanged). Top-right wake unchanged.

## Round 211 (Dec 2026) - DONE
- Night Notes: anonymous 140-char lines (backend/notes.py, collection night_notes). POST blocks links/emails/10+ digit phone numbers/abuse (incl. leetspeak); self-harm phrases return "support" (Samaritans 116 123, NHS 111, 999) and are not stored; 5 notes/hour per IP (last XFF hop). Owner (NOTES_OWNER_EMAIL, Google sign-in) gets /api/notes/manage + DELETE in the notes panel. Writing lives in more -> night notes; NotesDrift shows faint, slow drifting notes on Eigengrau (night side, not sleeping) only. iteration_211 passed; the HARM false positives are fixed afterwards.

## Round 212 (Dec 2026) - DONE
- Quiet "full screen" button top centre (corner-tc, fullscreen-top-button) between more and wake; idle-hides with the corners; label hides under 330px. Esc in full screen only leaves full screen (keyboard lock removed; a 600ms guard after exiting stops a wake); outside full screen Esc wakes. "experience" in more kept.

## Round 213 (Dec 2026) - DONE
- Swapped top corners: more is top-right (panel opens from the right), wake / morning sleep is top-left. Done with CSS on .corner-tl/.corner-tr (class names kept).

## Round 214 (Dec 2026) - DONE
- Top-left wake label is now "morning" (same action). A quiet "eigengrau" mark (AboutMark, eigengrau-mark) sits bottom centre on both sides, never idle-hides and opens the about text. Night notes on phones now drift within the screen.

## Round 215 (Dec 2026) - DONE
- New sleepless mode "Dreaming" (dreaming.js) after Sleepwalking: random generated dreamscapes (palette, blobs, veils, motes, horizon) that regenerate every 45-75s with 12s crossfades, plus glimpses of calm night/morning modes drawn off-screen at 55% for 14-24s, every 30-70s. Generated bell/drone music per visit (BUILD.dreaming). No flashing/shake. iteration_215 passed.

## Round 216 (Dec 2026) - DONE
- "screen off" chip in more (ScreenOff.js): a full black layer above everything (highest z-index, no cursor). Sound and timers carry on. The first tap/click/key brings it back and is swallowed (Esc does not wake, M does not mute), via a capture listener registered at import.

## Round 217 (Dec 2026) - DONE (settles Round 206)
- Double-tap/double-click on empty screen switches night <-> morning (doubleTap.js; ignores controls, panels, dialogs, screen off).
- Night notes are held (status "held", approved:false) until the owner approves them (POST /api/notes/{id}/approve); only approved notes (and older notes) drift; the owner panel lists waiting notes first.
- When the SLEEP timer ends (not the milkyway countdown), the mode switches to Dreaming and the black overlay thins to 0.45 over 25s; sound stays silent.
- Quiet screen-off button at the middle of the right edge (screen-off-corner), idle-hides and hides while more is open. iteration_217 passed; the sort issue and nits are fixed.

## Round 218 (Dec 2026) - DONE (guided-night reorder still WAITING)
- Notes in Dreams: dreaming.js loads approved notes (/api/notes) and about 2 in 3 glimpses carry one as faint italic words (max ~0.42 alpha, slow drift, fades with the glimpse). Test hooks: window.__dreamNote, __dreamNoteChance.

## Round 219 (Dec 2026) - DONE
- Removed the "stop this mode..." hover tooltip (data-tip) from the top-left morning/wake button; the button still works and keeps its screen-reader label.

## Round 220 (Dec 2026) - DONE (guided-night reorder still WAITING)
- New Note Alerts: Emergent-managed Resend (mailer.py, EMAIL_FROM_NAME=Eigengrau). A background task emails the owner when a note is held, at most 1 per 10 min (an atomic claim on night_notes_meta key alert).
- Awake Alarm: the wake panel has "start rising at" (type=time, localStorage sleep-site-awake-alarm). At that minute the rise starts and any running SLEEP timer ends; the page must stay open.
- Dream Journal: a "keep this dream" tab on the left edge in Dreaming saves the canvas as eigengrau-dream-*.png with a faint caption.
- iteration_220 passed; the mobile awake panel overflow is fixed (the panel now opens above).

## Round 221 (Dec 2026) - DONE
- Guided night follows the owner's order: Insomnia (dream) -> Sleep Paralysis -> Exploding Head Syndrome -> Dreaming -> Dawn Chorus, 3 min each (15 min), and rests on Dawn Chorus. Intro text updated; charity panel and ways of ending unchanged.

## Round 222 (Dec 2026) - DONE (Round 223 iPhone app is for a later builder)
- HomeScreenHint.js: on iPhone/iPad Safari only (not in-app or other browsers, not already installed), after 8s a quiet card under the top row explains Share -> Add to Home Screen. Dismiss is remembered (localStorage sleep-site-a2hs-dismissed). Hidden while more is open or sleeping. Preview with ?a2hs=1.

## Round 223 (Dec 2026) - DONE (Round 224 iPhone app is for another builder)
- "more" menu removed. Night side: the left column (side-night) holds the sleepless list, SLEEP/dream/hum/moon sync/drift/drip/night notes/screen off/(keep this dream)/303 and guided night, with the "sleep" word bottom-left; the right side shows only "morning modes" (relabelled from "morning") plus the dawn countdown. Morning side: the right column (side-wake) holds "night" (back), the morning list, morning dream and sun sync, with "wake" rise/alarm bottom-right. Never both sides. Top centre: full screen + MUTE. Charity/visitors/legal sit in a quiet line above the eigengrau mark (inside the side column on phones and landscape phones). Switching sides stops drift. On bright skies the eigengrau mark gets a dark pill.
- iteration_221: the flows passed; the phone/landscape neutral-item clipping, drift on the morning side and mark contrast are fixed, checked with elementFromPoint.

## Round 224 (Dec 2026) - DONE (iPhone app is now Round 225, another builder)
- B key (600ms guard like M/A, ignored in inputs/dialogs) toggles an original site-made trip-hop beat (tripHop.js): 78 BPM, swung dusty drums, sub bass in A minor, dark saw pad, vinyl crackle, a short delay on the snare. It rises from near silence to a safe 0.55 over about 75s through the master chain (MUTE/M/SLEEP fade apply); B again fades it out over 4s; going to the morning side fades it too. Test hooks: window.__beatOn, __beatScale.

## Round 226 (Dec 2026) - DONE (website)
- The sleepless list in the left column now uses the same computed styles as the morning list (title + names: font, size, weight, letter-spacing, line-height, padding, list gaps; li/list-item and inline-flex items; the title is no longer hidden in short landscape). Checked with getComputedStyle at 1440, 390, 360 and 844x390.

## Round 228 (Dec 2026) - DONE (website)
- On-screen MUTE button removed (top centre now only has full screen). The M key still toggles mute (window.__muted); checked on desktop, phone and sideways phone.

## Round 229 (Dec 2026) - DONE (website)
- Night side: an alarm chip "wake rising at" (night-alarm-input) shares the same alarm state/localStorage as the morning wake panel.
- Owner chose "match sleepless": the night-side "morning modes" button now uses the .ml-label title style (small spaced capitals, weight 400, same colour/size) with no pill; the morning list title already matched. Checked with getComputedStyle at 1440, 390 and 844x390.
- (Round 229 addition) The morning-side "night" button is removed. The way back to night is double-tap on empty screen, sun sync at sunset or a fresh visit; the morning side has no visible on-screen button for it.
- (Round 229 addition) An always-visible side switch (side-switch, top right, never idle-fades): "morning modes" at night, "sleep" in daylight (morning-sleep-button, replaces "night"), same .ml-label style, same fades. Checked idle visibility and clickability at 1440, 390 and 844x390.

## Round 229 fix + Round 230 (Dec 2026) - website
- The daylight "SLEEP" switch keeps its font/size/spacing, now dark text (rgba(28,16,8,.95)) on a soft cream pill, readable on every morning mode.
- Round 230: removed the "charity" label before the charity spotlight; the name, kind line and link are unchanged.
- (Round 230 addition) The bottom-right "wake" rise button + timer line shows on both sides again.
- iteration_224: the daylight SLEEP switch passes (one cream pill, dark text, matching title font, readable on good morning/Dawn Chorus/You Made It, desktop+phone). The charity label is gone; wake rise shows on both sides.

## Round 231 (Dec 2026) - DONE (website)
- "sleep" (Milky Way) and "wake" (rising music) are never on together: choosing sleep stops the rise (awake.stop); choosing wake leaves Milky Way for Eigengrau, then rises; an alarm during Milky Way leaves it too. The SLEEP timer still disables/stops wake. iteration_225 passed on desktop and phone (0 frames with both on).

## Round 232 (Dec 2026) - DONE (website)
- A "tingle" button at bottom centre (between sleep and wake, above the charity line and eigengrau mark) shows every option from both sides at once; the side columns' children render at zoom 0.78. Tap again or Esc closes (Esc does not switch side); no idle fade while open. Outside tingle, never-both stays. iteration_226 passed; the guide chip on the morning side, the soft bottom fade of the columns and dimmer drifting notes behind the lists are fixed.

## Round 233 (Dec 2026) - DONE (website)
- Morning-side always-visible top-right switch back to night now reads "sleepless modes" (same small spaced caps, cream pill, nowrap). Behaviour unchanged. Verified at 1440x860, 390x844 and 844x390.

## Round 234 (Dec 2026) - DONE (website)
- 8 App Store screenshots (Dawn Chorus, Eyelid Hallucinations, Dreaming, You Made It; iPhone 6.9" 1320x2868 and iPad 13" 2064x2752, RGB PNG) in frontend/public/app-store-screenshots/ plus a zip. Generated by scripts/app_store_shots.py (headless Chromium, controls hidden, eigengrau mark kept). Private unlinked page /app-store-screenshots (AppStoreShots.js, noindex) with previews, per-image download and download all.

## Round 235 (Dec 2026) - DONE (website)
- Minimal facade: tingle closed shows only the side switch, tingle (never fades, also tappable while sleeping) and the eigengrau mark. Everything else (lists, chips, big sleep/wake, full screen, neutral foot) only with tingle open; big sleep now also shows in morning tingle. Running statuses (guide status, SLEEP countdown, drift stop, wake corner while rising) stay visible (side children hidden with display:none so short screens do not clip). iteration_227 + fixes.

## Round 236 (Dec 2026) - DONE
- eigengrau.zip (frontend, backend, mobile + README.txt with env var names only) at frontend/public/eigengrau.zip, ~20.9 MB, built and secret-scanned by scripts/make_eigengrau_zip.py (excludes .env, node_modules, builds, caches, .git, backend/tests, app-store-screenshots; strips hard-coded sk_ fallbacks in the zipped copy). Private page /download-eigengrau (DownloadZip.js), noindex + robots.txt Disallow. Re-run the script after code changes.
- Fix (Round 236): download buttons are plain links (/eigengrau.zip and the screenshots zip) with target=_blank and no download attribute. Downloads were silently blocked when the page sat inside a sandboxed preview iframe, so a FramedNote now offers "open it in its own tab" when framed.

## Round 237 (Dec 2026) - DONE (website)
- Both side links (sleepless-switch-button top-left, morning-switch-button top-right) always show, identical slim white spaced caps (soft shadow in daylight), never fade. Tapping one shows that side's options (78%, .is-opts) and switches side if needed; tap again or Esc hides. Double-tap works with options open and hides them; optsSide clears on any other side change. Running statuses stay visible when idle. iteration_228 + fixes. Check script: scripts/facade_check.py.

## Round 238 (Dec 2026) - DONE
- /app/docs/eigengrau.png (1920x1080 real capture: Eigengrau screen, both side links, about text, tingle, mark; scripts/github_shot.py). /app/README.md for GitHub (image, about, link, modes, features, charities, safety notes, folders, env var names). make_eigengrau_zip.py now adds README.md + docs/; zip 22.3 MB, scan clean.

## Round 239 (Dec 2026) - DONE (website)
- Corner sleep (now-sleep-word, both sides; from morning it fades to night Milky Way) and wake (+ rise timer) always shown, never idle-fade. spangle-button beside tingle in .centre-links goes to Eyelid Hallucinations (goSide from morning) and closes tingle/side options. Phone: sleep and wake share the bottom row, centre links above them. Morning: sleep/wake get a dark pill + light text for contrast. iteration_229 passed (0 overlaps in 24 states).

## Round 240 (Dec 2026) - DONE (website)
- fullscreen-top-button back at top centre (.corner-tc), always shown (also idle/sleeping), slim white spaced caps like the side links (icon removed), "exit full screen" while on, soft shadow in daylight. Esc exits full screen only. Desktop/sideways: same row as the links; phone: just above them.

## Round 241 (Dec 2026) - DONE (website)
- Tingle removed (state, button, CSS). neutral-foot (charity, visitors, legal & privacy) now ends both sides' options. spangle -> "spangled" (spangled-button, .centre-link). Sides start below the top links. Duplicate text removed: noscript no longer repeats the meta description (now "Eigengrau needs JavaScript turned on."), hidden sr-only h1 removed, side list headings hidden (top links say it). NotesDrift hidden while options open. README + docs image + zip refreshed. iteration_230 passed + fixes.

## Round 242 (Dec 2026) - DONE (website)
- "spangle" label back (spangle-button). Sleepless options open on arrival (optsSide initial "night"); stay open (no idle fade) until SLEEPLESS MODES tap, Esc or switching to morning. Full screen button reads "fulfill" always and glows gently while on. Fix: window.__optsOpen stops SafetyStop's Esc wake/morning while options are open (Esc only closes them). README, docs image, zip refreshed.

## Round 243 (Dec 2026) - DONE (website)
- Charity spotlight, visitor count and legal & privacy moved from the end of the side options into a small "more" (MoreMenu reused, more-button / more-panel, inline panel below it) on both sides. Closes on tap again, Esc (only the panel) and outside tap; the panel closes when the options close. README mentions it; zip rebuilt.
- Fix (Round 243): opening "more" scrolls its side column to the end so the whole panel shows above the soft bottom fade (was cut at 1920x800 and shorter); panel legal link/visitor count brighter.

## Round 244 (Dec 2026) - DONE (website)
- Side options show only the mode list + "more..." (MoreMenu per side) holding every chip, alarm, guided night, keep this dream, 303 and charity/visitors/legal. Panel re-reveals itself (MutationObserver) when statuses appear; night column widens on phones/landscape and lays out in 2 columns on short landscape. Choosing Eigengrau shows the about text (showAbout). Labels: "awake" (bottom-right), both side links "MODES". awake (tap or alarm) also fades to good morning; on morning it just starts the rise. README/picture/zip refreshed. iteration_231 passed + fixes. Known: 568x320 (SE landscape) side column too short.

## Round 245 (Dec 2026) - DONE (website)
- Full screen button reads "pillfill" (was "fulfill"); behaviour, glow and Esc unchanged. README, GitHub picture and zip refreshed.

## Round 246 (Dec 2026) - DONE (website)
- pillfill glow beats like a slow resting heartbeat (1.2s cycle, faint, reduced-motion: static) only while full screen is on. Fix: Esc in full screen now always only leaves full screen, even with options or more... open (SafetyStop handles full screen before the open-panel bail; Stage/More Esc handlers skip while full screen).

## Round 247 (Dec 2026) - DONE (website)
- The playing mode's NHS link (NhsLink in ModeList.js) moved from under the night list into "more..." (first item). Morning modes have no NHS links. Short-landscape more... grid: 3 columns from 800px wide, compact 2 columns below, so everything fits. Zip rebuilt.

## Round 248 (Dec 2026) - DONE (website)
- spangle link removed (Eyelid stays in the list); full screen reads "fulfill" again with the heartbeat glow (keyframes fulfill-heartbeat). Dead centre-link CSS removed. README, picture, zip refreshed.

## Round 249 (Dec 2026) - DONE (website)
- Visits/refreshes begin on Eyelid Hallucinations (loadIndex; wasStopped ref no longer resets to index 0 on mount). 20 new generated paintings rel31-rel50.jpg (1152x773) in frontend/public/eyelid/ (50 total, names in eyelid.js NAMES), same rotation. Zip rebuilt.

## Round 250 (Dec 2026) - DONE (website)
- Eyelid Hallucinations: each painting's NAMES entry (hyphens as spaces) drawn on the canvas, right-aligned at 58% height, max alpha 0.38, fading in with the blend and out ~2.5-4.3s into the hold. Zip rebuilt.

## Round 251 (Dec 2026) - DONE (website)
- Visits start on Eigengrau again (sleepless options open). Eyelid Hallucinations moved to 2nd in EFFECTS (list + dream cycle order). Eyelid HOLD 19500 + FADE 3500 = 23s per painting; drift range unchanged (spread over the longer life); name timing unchanged. Zip rebuilt.

## Round 252 (Dec 2026) - DONE (website)
- About text shows by itself once, 1.5s after a visitor's very first arrival (localStorage eigengrau-about-seen set when shown). Mark tap / choosing Eigengrau still show it any time. Small screens: about text on a soft dark card; short landscape puts it to the right of the modes list. Zip rebuilt.

## Round 253 (Dec 2026) - DONE (website)
- "wait" (wait-button) bottom centre between sleep and awake, same style, fixed just above the eigengrau mark; toggles the shared mute (same state as M), glows while on, title explains it. Audio unlock now listens to pointerdown/touchstart/touchend/mousedown/click/keydown and only removes itself once the AudioContext is really running. README + zip updated.

## Round 254 (Dec 2026) - DONE (website)
- Top-centre "fulfill" removed. "keep" (keep-button) beside wait in .wait-pair at the bottom centre: toggles full screen, orange heartbeat glow while on, Esc leaves full screen only. Phones: wait+keep sit just above the sleep/awake row. README, picture, zip refreshed.

## Round 255 (Dec 2026) - DONE (website)
- wait/M: mute gain fades with time constant 1.1s (about 4s to silence/back). SoundHint.js: faint "tap anywhere for sound" at top centre while AudioContext is not running and wait is off. keep: screen wake lock while full screen (re-taken on visibility return, released on exit). Eigengrau grain back to pre-Round-162 (v = 7 + breathe + rand*9): brightness 8.0 -> 13.4 desktop, 7.3 -> 12.9 phone; drone shade hidden on Eigengrau (.is-eigengrau). Picture + zip refreshed.

## Round 256 (Dec 2026) - DONE (website)
- Eigengrau only (eigengrauFine in effects.js): 1px grain from a fresh 192px noise tile laid at a random offset each frame, no smoothing; v = 10.5 + breathe + rand*10. Brightness 13.4 -> 17.4 desktop, 12.4 -> 16.8 phone. Insomnia/Apnoea/RBD keep the shared grey. Crops: scripts/out/cmp_1920.png, cmp_390.png. Picture + zip refreshed.

## Round 257 (Dec 2026) - DONE (website)
- App preview videos: public/app-store-screenshots/eigengrau-app-preview-{iphone,ipad}.mp4 (886x1920 / 1200x1600, H.264 High, 30 fps, 20 s, AAC stereo 48 kHz with the site sound). Made by scripts/app_preview.py (virtual clock frame capture + live Web Audio recording) and scripts/app_preview_encode.sh; checked by scripts/app_preview_check.py. Added an "App preview videos" section to /app-store-screenshots.

## Round 258 (Dec 2026) - DONE (website)
- Eigengrau grain breathes (8 s): density 0.6-1, strength +-7..11 around mean 15.5 (effects.js). Wait glow: registered --wait-on (3.5 s transition) x --wait-breath (7 s loop) in App.css. Square 1080x1080 15 s trailer eigengrau-trailer-square.mp4 (A=7 B=10 X=2 NAME=trailer app_preview_encode.sh square) on /app-store-screenshots. Checks: scripts/grain_breath_check.py.

## Round 259 (Dec 2026) - DONE (website)
- NHS link for the playing night mode always on screen under the top-left MODES link (beside it on sideways phones), never fades; removed from more...; list moves down (.stage.has-nhs .side). Check: scripts/nhs_check.py. Zip rebuilt.

## Rounds 260-264 (Dec 2026) - DONE (website)
- 260 SkyArc.js (sun/moon on faint arc, timezone placed, __sunShift/__skyTick hooks). 261 sun+moon sync always on (sunSync.js tzCoords; arrival never switches; moon veil off on Eigengrau; MoonInSky removed). 262 removed drift, drip UI, night notes (frontend + backend notes.py/mailer.py), Kettle, Morning Walk, Open Window, morning more.../morning dream. 263 Journey.js rotate button (milkyway -> night modes -> morning modes -> madeit, 2 min, __journeyMs). 264 night more... removed (More, Guide, Rotate, DreamJournal, ScreenOff, VisitorCount, useAcidSounds deleted); charity + legal links under about text (About.js). Dawn note only at night. Checks: scripts/r264_check.py, journey_check.py, sky_check.py. Backend drip router left (unused). Zip + GitHub picture rebuilt.

## Round 265 (Dec 2026) - DONE (website, Rotate Pace)
- RotatePace in Journey.js: "N min each" under rotate, menu 1/2/3/5 (default 2, localStorage eigengrau-rotate-mins); current mode keeps its timer, change applies from next mode. Bottom row lifted to 74px (>640 wide) / 64px (<=340 tall). Checks: scripts/r265_check.py, pace_check.py.

## Round 266 (Dec 2026) - DONE (website)
- keep button reads "full screen" (same testid keep-button, same behaviour); stacks onto two lines on phones/sideways; tighter row on sideways/very short screens; compact about card on short portrait phones. README + picture + zip updated.

## Round 267 (Dec 2026) - DONE (website)
- Labels: pause music (wait-button), rotate modes, sleep countdowner (+ SleepLength line/slider 5-180, key sleep-site-fade-mins), set alarm (awake-button opens alarm panel; awake-alarm-line "alarm off/HH:MM"; tap-to-rise removed; stop the rise in panel). Pinned corners on phones/sideways, two-line labels where tight, sideways/short about card. Checks: scripts/r267_check.py, r267_behave.py.

## Rounds 268-269 (Dec 2026) - DONE (website)
- 268 sundial (SkyArc.js dial(): sun right->left by day, moon left->right by night, 4 min cross-fade at sunrise/sunset). 269 about instant on first visit (data-instant), SoundHint.js clear instructions + browser-specific follow-up (after 8 s or a tap that does not unlock), shown inside the about card while it is up. Checks: scripts/r268_check.py, r269_check.py.

## Round 270 (Dec 2026) - DONE (website)
- Slider bug: the mode list (z 9999) covered the sleep panel, so pointerdown closed it; open bottom panels now lift .hud-bottom (z 10003) and the title-stack. "sleep countdown" label; second tap leaves the Milky Way (countdown off); no growing size. Sundial asks for browser location (askLocation in sunSync.js), timezone fallback. Checks: scripts/slider_drag.py, r270_check.py.

## Round 271 (Dec 2026) - DONE (website)
- Rotate modes no longer starts with the Milky Way (sleep countdown): JOURNEY = night modes + morning modes; after You Made It (one pace length) JourneyEnd fades picture (black overlay z 20000) and sound (out gain) over 12 s; tap/key brings it back. Check: scripts/r271_check.py.

## Round 273 (Dec 2026) - DONE (website renames)
- "pause mode", "rotate through modes", "full screen mode" (labels, hover text, aria, README). At most two lines on tight screens; sleep countdown two-line up to 1340 wide; bottom row a little higher on sideways; compact about card on 421-460 tall sideways and <=340 tall.

## Round 274 (Dec 2026) - DONE (website)
- First-visit about: shown at once on mount with no visibility gating (a hidden-reporting page never showed it); stays until clicked so a prerendered page still has it waiting. SoundHint reads window.__aboutOn so the separate note never shows beside the about card. First-visit about stays until clicked; clicking any about text closes it. Check: scripts/r274_check.py.

## Round 275 (Dec 2026) - DONE (website)
- "paused mode" (label, hover, aria, README). About text shows on every visit, at once, until clicked (no seen flag). Sleep countdown two-line up to 1460 wide.

## Round 276 (Dec 2026) - DONE (website)
- Picking any mode closes the about text (modeId prop); a tap on the about text over a list item closes it and picks that mode (elementsFromPoint). Goodnight line in JourneyEnd fades in 4 s into the final fade. Check: scripts/r276_check.py.

## Round 277 (Dec 2026) - DONE (website)
- About text (every visit and from the mark) shows 13 s then fades over 2.5 s (SHOW_MS 15500, keyframes about-13 / about-13-instant). Check: scripts/r277_check.py.

## Round 278 (Dec 2026) - DONE (website)
- Alarm set in this visit: picture (alarm-dim z 9) and sound (out gain) fade to nothing over 8 s until it rises; clearing it brings both back. Dreaming removed from the list and rotate (SLEEP timer end no longer switches to it). Sleepwalking rebuilt: 5 generated dark paintings (public/sleepwalk) cross-fade; a dark figure walks to one of 3 dark doors; pointer/tap highlights a door; on arrival it quietly restarts (no reward). Mid-width (641-1200) bottom row labels wrap; centre row higher at 641-940. Check: scripts/r278_check.py.

- Round 279 (Dec 2026): mode options hidden while the about text shows; they fade in (2.5 s) as it fades out or is closed.
- Round 280 (Dec 2026): Sleepwalking footsteps (Web Audio, quiet, follow the walk, silent when paused/alarm waiting); phone/sideways door layout fits free space above bottom buttons; phone centre row stacks again; sideways mode list ends above centre row. Goodnight words still pending from user.
- Round 281 (Dec 2026): legal & privacy rewritten: voluntary sleep health portal, no donations, no advertising; removed donations and stale visitor-count bullets; settings list updated. Open question: hidden "memory" secret still has Donate 50p Stripe gate.
- Round 281 decision (Dec 2026): removed memory secret, Google sign-in, Stripe 50p donation (frontend + backend auth/payments/drip routers); legal updated.
- Round 282 (Dec 2026): JavaScript-free SEO page inside #root in index.html (about, plain-words mode descriptions with NHS links, support charities near top, legal); hidden with JS via html.js class.
- Backlog: iPhone app still calls /api/auth (remove sign-in there in its round).
- Round 283 (Dec 2026): top-left link reads "sleep modes", top-right "awake modes"; fit checked at 14 sizes.
- Round 284 (Dec 2026): bottom controls moved into a "modal options" panel (bottom-centre link; tap again/outside closes). Fixed rotate label overflow, slider panel clamp, landscape gap.
- Round 284 fix: alarm vs sleep countdown/rotate are mutually exclusive (either turns the other off; dimming lifts).
- Round 286 (Dec 2026): Sleepwalking mode removed from website (effects list, rotate, NHS map, nojs page, README; sleepwalking.js and public/sleepwalk paintings deleted).
- Round 287 (Dec 2026, website): options link glows slowly while countdown/alarm set; 11 plain SEO mode pages at /modes/<slug>.html (scripts/make_mode_pages.py), sitemap + nojs links, /?mode=<id> opens a sleep mode.
- Round 288 (Dec 2026, website): renames countdown / pause / cycle / full screen everywhere; share card og-image.jpg (scripts/make_share_card.py) + og/twitter tags on home and mode pages; sundial sun/moon hover or tap shows the time.
- Round 289 (Dec 2026, website): renames sleep modes -> sleepless modes (top-left link), full screen -> expand, set alarm -> alarm; fit checked at 14 sizes (scripts/fit_check.py).
- Round 290 (Dec 2026, website): "awake modes" -> "awakened modes"; sundial time pill 20px lower.
- Round 291 (Dec 2026, website): AFX acid mode removed (afx.js, acid.js synth, EFFECTS/ACID_MODES); acid secret now reveals Mayday only.
- Round 292 (Dec 2026, website): top links now "sleepless" and "wakened".
- Round 293 (Dec 2026, website): about text now "Eigengrau is a peaceful, atmospheric experience..." (about card, nojs page, mode pages, README).
- Round 294 (Dec 2026, website): sundial wider (measured from labels/NHS link), hover shows time + sunrise/sunset in, moon phase name, night trail behind moon, arc warms grey->amber before sunrise and cools before sunset.
- Round 295 (Dec 2026, website): seasonal sun height - arc peak scales 0.4..1 with sin(noon altitude) for visitor lat/date (noonAltitude in sunSync.js).
- Round 296 (Dec 2026, website): full-moon glow on sundial moon (lit>0.85 ramps opacity/drop-shadow); 6 wakened mode pages added (17 total), sitemap + nojs links, /?mode= accepts wakened ids.
- Round 297 (Dec 2026, website): cycle timer (m:ss to next mode) above options; hides with panel open, on stop and during final fade.
- Round 298 (Dec 2026, website): sky decides sides (sidesOpen/useSides in sunSync.js); closed side faded look-but-dont-touch (sleepless link faded by day, sunrise button at night); day arrival good morning; cycle/?mode/alarm respect open sides; secret modes first 30s of each hour (useSecretHour).
- Round 299 (Dec 2026, website): sun 15px / moon 18px (1.5x), halo scaled, phone arc top 40px; "expand" -> "full screen"; "countdown" -> "sleep countdown".

- Round 300 (Dec 2026, website): Eigengrau in both the sleepless and wakened lists, never faded; arrival on Eigengrau day and night; cycle starts on Eigengrau once. iPhone app part pending.
- Round 301 (Dec 2026, website): sunrise unlock bloom of the wakened side, secret-hour chime, faded list closes after picking Eigengrau. iPhone app part pending.
- Round 302 (Dec 2026): absolute canonical/og:url/og:image/JSON-LD on the home page (https://eigengrau.life/); sitemap URLs verified 200 with no redirect.
- Round 303 (Dec 2026, website): renames create a sleep countdown / pause effects and noise / cycle modes; S key peeks at secret modes. GitHub link pending repo URL.
- Round 304 (Dec 2026, website): override toggle in options (all modes + secret modes open, this visit only). Sundial realism + reset-to-timezone pending user answers.
- Round 305 (Dec 2026, website): bigger sundial arc, soft sun/moon glow, reset to timezone / use my location; override glow. GitHub link pending URL.
- Round 306 (Dec 2026, website): override now hides everything but the secret modes list (replaces Round 304); back via override, Esc or tap outside.
- Round 307 (Dec 2026, website): "alarm" renamed "set morning alarm" (label, hover, screen reader, README); small sideways phone panel tightened. Options rollover item pending clarification.
- Round 308 (Dec 2026, website): renames "cycle through zones" and "set a gentle wakeup alarm"; small sideways phone panel labels may wrap.
- Round 309 (Dec 2026, website): B beat fixed (audible within ~4s instead of ~25s; no longer stopped when moving to the wakened side).
- Round 310 (Dec 2026, website): secret modes (Mayday + new "beats" item) pickable any time once shown via S, override or the hourly reveal.
- Round 312 (Dec 2026, website): options opens on mouse rollover, closes gently after leaving link+panel; touch still taps.
- Round 313 (Dec 2026, website): override renamed "activate everything"; opens all modes on both sides + secret modes (replaces Round 306 screen).
- Round 314 (Dec 2026, website): "activate everything" renamed "activate secrets".
- Round 315 (Dec 2026, website): home title "you own your time: eigengrau" (also og/twitter title, kept while running); meta description starts "You own your time."
- Round 316 (Dec 2026, website): "you own your time" faint line after the about text fades (~8 s, avoids UI).
- Round 317 (Dec 2026, website): night tab title "sunrise in Xh Ym: eigengrau". Your Night Lines waiting for user wording.
- Round 318 (Dec 2026, website): sleepless / sunrise-wakened links open their lists on mouse hover (160ms intent), stay open; touch unchanged.
- Round 319 (Dec 2026, website): side lists close ~0.5s after mouse leaves link+list (fade), like options.
- Round 320 (Dec 2026, website): beats 78 -> 70 BPM; kick 0.9 -> 0.54, bass 0.45 -> 0.27 (40% quieter low end).
- Round 321 (Dec 2026, website): "acid" item in secret lists (toggle rave); flash rate 1.25/s, colour steps 2.5/s (reduced motion 0.33/s, 2/s).
- Round 322 (Dec 2026, website): quiet AFX-style rumble in beats (gain 0.06, ~12 dB under bassline).
- Round 323 (Dec 2026, website): "wakened" renamed "sunrise" everywhere (link, aria, mode pages "Sunrise modes", README).
- Round 324 (Dec 2026, website): braindance secret mode (beat-synced glitch visuals, starts beats), acid squelch with the rave, alarm birdsong rise.
- Round 325 (Dec 2026, website): "secrets" option (bottom of options); secret modes in a footer row (not main lists); auto-off after 5 min.
- Round 325 (Dec 2026, website): Mayday removed completely; typing "acid" just starts the rave; footer row = braindance, beats, acid.
- Round 326 (Dec 2026, website): faded modes can be picked; only real sunrise/sunset changes move the visitor.
- Round 327 (Dec 2026, website): braindance colour burst after beat full volume (gradual 20s, no reds); secrets row dims over 5 min.
- Round 328 (Dec 2026): share card gold line in IBM Plex Mono; background capture hides the "you own your time" line.
- Round 330 (Dec 2026, website): about text is only "Eigengrau is a peaceful, atmospheric experience for those who cannot sleep." (no-JS page, mode pages, README).
- Round 331 (Dec 2026, website): "you own your time" -> "look away" (faint line, day/saved title, og/twitter title, description, README).

- Dec 2026 Round 332 (website): the about card shows on two lines with the break after "peaceful,"; screen readers get one sentence; the plain search pages keep one sentence. Checked at phone, small phone, sideways, tablet, laptop and desktop sizes.

- Dec 2026 Round 333 (website): "story book" option in options (StoryBook.js): links to https://www.audible.co.uk/ep/sleep-for-members and https://nosycrow.com/stories-aloud-free-audiobooks/ (new tab), plus an eigengrau volume slider (audio.js vol gain after mute; sessionStorage eigengrau-volume). The alarm tune is not affected.

- Dec 2026 Round 334 (website): new sleepless mode "distraction" after RBD (distraction.js visual: rainy window, soft lights, no flashing; distractionSounds.js: generated rain, café murmur + clinks, distant traffic + passing cars, fan hum, each layer drifting every 20-40s). Mode page /modes/distraction.html (18 pages), no-JS list, sitemap, README.

- Dec 2026 Round 335 (website): distraction mix panel (DistractionMix.js, "mix" under the NHS link): four sliders (sessionStorage eigengrau-distraction-mix, 50 = original level), and the 30 min sleep fade switch (on by default, sessionStorage eigengrau-distraction-fade), with fade gain = min(1, fade / countdown level) so the quieter one wins. Distraction keeps playing during a sleep countdown.
- Round 335 follow-up: the sleep countdown panel on the sleepless side now opens to the right (it was off-screen on the left); rain drops and clinks stop being generated once the distraction fade is silent.

- Dec 2026 Round 336 (website): plain /privacy.html and /support.html (scripts/make_info_pages.py, mode-page style, no JS), linked from the legal panel and the mode-page footers, in the sitemap. Round 337: the legal & privacy link moved from the about card to a faint fixed bottom-right footer link (.legal-foot), always reachable.

- Dec 2026 Round 338 (website): low swarming beat under the beats secret (tripHop.js swarm(): 4 sine/triangle voices at root, root, 2x, 1.5x; ±18 cent drifting detune, slow pan, random off-beat sixteenth pulses avoiding the kick steps; total peak ~0.05 under the 0.06 rumble; low-pass 150 Hz).

- Dec 2026 Round 339 (website): "add sunset & sunrise to calendar" in options after the alarm (SunCalendar.js): next sunset + following sunrise from sunSync placeCoords/sunTimes; .ics download (2 VEVENTs, UTC, 15 min, transparent) and Google Calendar template links; no data sent to us.

- Dec 2026 Round 340 (website): about text has no full stop; the charity spotlight moved out of the about card into a faint fixed bottom-left footer line (.charity-foot, ellipsis on narrow screens, full text in its title), opposite legal & privacy.
- Dec 2026 Round 341 (website): removed the comma after "peaceful" in the about text.
- Dec 2026 Round 342 (website): the calendar option also offers the next full and new moon (moon.js nextMoonEvents, same mean synodic cycle as the sundial); .ics now eigengrau-sun-and-moon.ics with 4 events; short-landscape panels lay out in two columns. The no-JS page and 18 mode pages use the comma-free sentence (generator edited).
- Dec 2026 Round 344 (website): about text "Eigengrau is a peaceful" / "and atmospheric experience for those who cannot sleep"; no-JS page and 18 mode pages updated via generator.
- Dec 2026 Round 345 (website): options panel about 25% smaller (item text 19.2->14.4px desktop, 16.8->12.8px phones), tighter gaps/padding, sub-panels (countdown, calendar, story book, alarm, pace) zoom 0.82; phone taps kept >=21-24px.
- Dec 2026 Round 346 (website): mode name written "Distraction" (list, cycle, mix labels, mode page via generator, no-JS page, privacy page, legal panel, README); ordinary uses of the word unchanged.
- Dec 2026 Round 347 (website): Distraction gains generated "waves" (surf swells + foam) and "fire" (roar + crackles + pops) layers with mix sliders (0-200%, in the fade); mix panel hides the sleepless list while open. FullMoonGlow (moon.js) on full-moon nights: silver radial glow + faint "full moon tonight" note, no flashing.
- Round 347 follow-up: on short landscape screens the mix panel is a centred two-column grid so all 6 sliders, the fade switch and close fit.
- Dec 2026 Round 348 (website): comma after "peaceful" restored: "Eigengrau is a peaceful," / "and atmospheric experience for those who cannot sleep"; no-JS page and 18 mode pages via generator.
- Dec 2026 Round 349 (website): about line 2 ends with a full stop; options panel ~20% smaller again (items 14.4->11.5px desktop, 12.8->10.9px phones; sub-panels zoom 0.7/0.78); the options link sits on the eigengrau line to its right (phones: mark shifted left 34px, legal & privacy wraps to two lines under 420px, charity shortened).
- Dec 2026 Round 350 (website): footer link "legal & privacy" renamed "notices" (button, panel title, dialog label, no-JS heading, README); the phone two-line wrap rule removed.
- Round 350 follow-up: footer items (charity, eigengrau, options, notices) aligned on one line at all sizes.
- Dec 2026 Round 351 (website): "options" moved to the bottom-right corner just left of "notices"; eigengrau mark centred again; options panel opens above that corner; short-landscape calendar/story panels use a 2-column flow anchored to the panel corner.
- Dec 2026 Round 352 (website): footer charity line starts hidden, then cycles: fade in 6 s (3 s after the about text has gone) -> 20 s shown -> fade out 6 s -> 40 s hidden -> next charity (CharityFooter useCharityCycle, data-shown, CSS opacity transition; reduced motion 1.5 s). Not aria-hidden; not clickable while hidden.
- Dec 2026 Round 353 (website): Distraction scenes (distraction.js reads store.mix: waves >100% blends to a moonlit shoreline, fire >100% to warm firelight with embers, eased ~4 s); full-moon shimmer (fullMoonShimmer.js: 5 high sines on A with swells + 5.5 Hz tremolo, peak ~0.008) while the hum plays on full-moon nights.
- Dec 2026 Round 354 (website): circle-with-sun logo: scripts/make_icons.py (favicon.ico 16/32/48, icon-48/192/512, apple-touch-icon, eigengrau-logo-mark.png, copy eigengrau-logo.jpg; original in scripts/assets); share card has the logo on the right (make_share_card.py); ?v=354 on icon and og:image URLs.
- Dec 2026 Round 355: README "Run locally" section (project type CRA 5 + CRACO 7 + React 19 JS, prerequisites, backend venv/pip/.env names/uvicorn on 8001 with curl checks, frontend .env + yarn start on 3000, production build, Expo app); commands verified; zip rebuilt.
- Dec 2026 Round 356: README shields.io badges grouped (Website, Backend, iPhone app, Sound and pictures, Infrastructure), versions from package.json/requirements.txt; all 20 badge URLs return 200.
- Dec 2026 Round 357 (website): "mute" in options after pause (audio.js hush gain at the end of the chain, setHushed ~30 ms; reads "unmute" in gold with lit dot; alarm tune has its own context so still rings).
