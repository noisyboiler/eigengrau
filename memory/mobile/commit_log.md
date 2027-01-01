## Iteration 1 — Eigengrau iPhone app (Round 225), first full mirror
- **Commit**: f2788bdc4923a37bdfd5a22c14602e628742ecc5 (base; mobile work sits on top of it, not committed by the agent yet)
- **Date**: 2026-12-02T04:01Z
- **Changes**:
  - Single-screen Stage (app/index.tsx) mirroring Stage.js: night side (left) / morning side (right), never both; controls fade after 3 s; double-tap switches sides
  - Visuals: the website's own canvas modes, bundled with esbuild into src/visual/visualHtml.ts, shown in a WebView (iframe on web)
  - Sound: the website's own site-made Web Audio, recorded per mode in headless Chromium into 120 s seamless loops (assets/sound/*.m4a), played by expo-audio with background playback; SLEEP fade, wake rise, alarm, lullaby, dawn birdsong, hum, 303, trip-hop beat, drip
  - Bang/jolt timeline (src/audio/events.json) drives the visual flashes for Exploding Head, Hypnagogic, RBD
  - Night notes (+ owner approve/remove with Google sign-in), drip settings, visitor count, guided night, sun/moon sync, drift, screen off, dream journal, kind line, legal, charity
- **Files modified**: app/_layout.tsx, app/index.tsx, app.json (background audio + location permission), src/theme.ts, src/api.ts, src/data.ts, src/audio/*, src/visual/*, src/hooks/*, src/components/{ui,Sides,Controls,Panels,NotesPanel,Overlays}.tsx, src/dreamJournal.ts, assets/sound/*, tools/visual/*
- **Web files referenced**: Stage.js, App.js, ModeList.js, effects.js, useCanvasEffect.js, audio.js, SleepFade.js, Awake.js, SafetyStop.js, Guide.js, Rotate.js, drift.js, drip.js, DripPanel.js, auth.js, NightNotes.js, About.js, Legal.js, CharityFooter.js, VisitorCount.js, ScreenOff.js, sunSync.js, moon.js, Dawn.js, KindLine.js, DreamJournal.js, AudioToggle.js, SleepModeCountdown.js, useHiddenTriggers.js, tripHop.js, lullaby.js, ambientBeat.js, App.css

## Iteration 2 — Round 226: sleepless and morning lists share one exact type style
- **Commit**: 4ce05da (base; changes on top)
- **Date**: 2026-12-02T04:08Z
- **Changes**:
  - Measured both lists in the preview: they already used the same shared `List` + `ModeItem` components (title Mulish 400 10px, 3px spacing, uppercase; names Cormorant Garamond 400 upright 17px)
  - Fixed weight / style / letter-spacing / line-height on that one shared style (names 22px line height, title 14px), so iOS can't render the two lists differently
  - The big "sleep" / "wake" words keep their own line height (1.25 × size) so they never clip
- **Files modified**: mobile/src/components/ui.tsx, mobile/src/components/Sides.tsx
- **Web files referenced**: none (app-only change); Round 226 section not found in requirements.md at the time

## Iteration 3 — Round 227: App Store build settings
- **Commit**: 9240380 (base; changes on top)
- **Date**: 2026-12-02T04:22:24Z
- **Changes**:
  - app.json: name "eigengrau", slug "eigengrau", scheme "eigengrau", ios.bundleIdentifier life.eigengrau.app, ITSAppUsesNonExemptEncryption false
  - Icon 1024x1024 opaque RGB made from the website's icon-512.png (gold closed eye on #232323), crisp-upscaled; adaptive icon, splash logo (transparent) and favicon to match; splash/adaptive background #232323
  - Background audio: UIBackgroundModes [audio] + expo-audio enableBackgroundPlayback; microphone permission removed (app never records)
  - Permissions: location "Lets sun sync follow sunrise and sunset where you are." (when-in-use only; Always/motion/full-accuracy texts removed), photos-add "Lets you save a dream postcard to your photos." (Save Image from keep-this-dream share sheet), Face ID text removed (not used)
  - Verified: expo config introspect, iOS prebuild in a temp copy (Info.plist, bundle id, 1024 icon), iOS export bundles OK, web preview loads
- **Files modified**: mobile/app.json, mobile/assets/images/{icon,adaptive-icon,splash-image,favicon}.png

## Iteration 4 — iPad layout (iPad support kept on)
- **Commit**: 18157ea (base; changes on top)
- **Date**: 2026-12-02T04:28:58Z
- **Changes**:
  - src/hooks/useUiScale.tsx: on iPad the controls layer is laid out in phone points and scaled up (portrait: shortest side / 600, landscape: height / 700, max 1.4). Phones (s = 1) unchanged
  - Scaled layers: controls, eigengrau mark + about text, kind line; safe-area insets and drift bounds converted to phone points
  - Wide (scaled width >= 760, i.e. iPad landscape): night side = list | options side by side; morning side = options | list
  - Panels (Sheet): max 540 pt wide, centred, same scale; sun place picker max 420 wide
  - iPad orientations already all four (Expo default ~ipad plist); iPhone stays portrait; app.json untouched
- **Files modified**: mobile/src/hooks/useUiScale.tsx (new), mobile/app/index.tsx, mobile/src/hooks/useDrift.ts, mobile/src/components/{Sides,ui,Controls}.tsx

## Iteration 5 — Round 228: on-screen mute button removed (app only)
- **Commit**: 0ed776b (base; changes on top)
- **Date**: 2026-12-02T04:43:01Z
- **Changes**: removed the top "mute" pill and its muted state from app/index.tsx; "full screen" stays centred at the top; everything else unchanged. engine.setMuted still exists but is no longer called. Website keeps its mute button (not touched).
- **Checked**: 390x844 night + morning, 1024x1366, 1366x1024 — mode list (phone 18,90), "morning modes" pill and full screen in place; no mute-button in the page
- **Files modified**: mobile/app/index.tsx

## Iteration 6 — Round 229 mirrored (alarm at night, matching titles, side switch)
- **Commit**: 25ee06b (base; changes on top)
- **Date**: 2026-12-02T05:03:43Z
- **Changes**:
  - Night side: "WAKE RISING AT --:--" chip (testID night-alarm) opens a "wake alarm" panel with the same hour/minute steppers + "no alarm" (shared AlarmSetter; same useAwake alarm as the morning wake panel)
  - One title style (ui.tsx TITLE) for "sleepless modes"/"morning modes" list titles and the side switch
  - Removed the "night" pill on the morning side and the "morning modes" pill on the night side
  - New SideSwitch (components/SideSwitch.tsx) outside the fading controls, top right: "MORNING MODES" at night (safety-stop-button), "SLEEP" in daylight (morning-sleep-button) in dark letters with a stacked light halo; same gentle 7 s fade (goSide); double-tap unchanged
  - Morning column and night dawn note moved down 36 pt to make room for the switch
- **Checked**: 390x844, 1024x1366, 1366x1024 on both sides; alarm set at night shows on the morning wake corner; switch stays visible when controls fade
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Controls,Sides,ui,SideSwitch}.tsx

## Iteration 7 — Round 230: "CHARITY" label removed
- **Commit**: ff67374 (base; changes on top)
- **Date**: 2026-12-02T07:15:17Z
- **Changes**: removed the small "CHARITY" label (and its style) from NeutralFoot in Controls.tsx; charity name link, kind line, visitor count and legal unchanged. Re-ran `yarn install --frozen-lockfile` because mobile/node_modules had been replaced (no .bin, wrong resolve version) which broke lint/export; restarted mobile.
- **Checked**: 390x844 and 1366x1024, night + morning sides
- **Files modified**: mobile/src/components/Controls.tsx

## Iteration 8 — Round 230: "wake" back bottom right on both sides
- **Commit**: ff67374 (base; changes on top)
- **Date**: 2026-12-02T07:27:31Z
- **Changes**: AwakeCorner (wake + rise timer line + wake panel) now rendered on the night side too, bottom right, mirroring "sleep" bottom left; dark backing box only on bright modes (morning side unchanged); still dimmed/disabled while SLEEP runs; same alarm; drifts with drift
- **Checked**: 390x844, 1024x1366, 1366x1024 night + morning: no overlap with column, sleep word, mark, foot; wake rises (out 0.03 -> 1), dims to 0.35 while SLEEP on
- **Files modified**: mobile/app/index.tsx

## Iteration 9 — Round 231: "sleep" and "wake" never on together
- **Commit**: 3301b02 (base; changes on top)
- **Date**: 2026-12-02T07:44:59Z
- **Changes** (mirrors frontend Stage.js/Awake.js): useAwake gains stop(); tapping "sleep" calls awake.stop() then Milky Way; tapping "wake" while off leaves Milky Way for Eigengrau then toggles; alarm callback ends SLEEP and leaves Milky Way; SLEEP chip still blocks wake. AwakeCorner takes onToggle.
- **Checked**: 390x844, 1024x1366, 1366x1024 both directions + rapid alternation (never both); alarm firing during Milky Way (phone) left Milky Way and started rising; SLEEP chip turned rising off
- **Files modified**: mobile/app/index.tsx, mobile/src/hooks/useAwake.ts, mobile/src/components/Controls.tsx
- Note: Round 232 ("tingle") is already in requirements.md but was not requested yet

## Iteration 10 — Round 232: "tingle" shows both sides at 78%
- **Commit**: 3301b02 (base; changes on top)
- **Date**: 2026-12-02T07:52:28Z
- **Changes**: new src/components/Tingle.tsx (TINGLE=0.78, Zoom = CSS-zoom-like scale with collapsed layout height, TingleButton). index.tsx: tingle state; bottom-centre button (bottom insets+56, in fading controls layer); while open both columns render (night left, morning right, width min((w-36)/2, sideW*0.78)), controls never fade; picking a mode from the other side's list calls goSide (gentle fade); charity foot only on the current side; dawn note moves into the right column during tingle. Sides take foot prop.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; open + closed; bounding-box overlap check (none except a pre-existing 8 px sliver between the phone night column edge and the MORNING MODES switch, closed state); taps on modes/chips inside tingle work; side switch via list picks both ways
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Tingle,Sides}.tsx

## Iteration 11 — Round 233: morning-side switch reads "sleepless modes"
- **Commit**: 7fac762 (base; changes on top)
- **Date**: 2026-12-02T09:15:20Z
- **Changes**: SideSwitch daylight label "sleep" -> "sleepless modes" (TITLE style, dark letters + stacked light halo kept), single line (numberOfLines 1) for label and halo layers; same goSide behaviour; testID morning-sleep-button unchanged
- **Checked**: 390x844 (box 233..378 x 54..88), 1024x1366, 1366x1024; tingle closed + open; no overlaps; tap returns to night side
- **Files modified**: mobile/src/components/SideSwitch.tsx

## Iteration 12 — Round 235: minimal facade, everything behind "tingle"
- **Commit**: fc7d963 (base; changes on top)
- **Date**: 2026-12-02T09:44:46Z
- **Changes**: index.tsx — with tingle closed only the side switch, tingle and the eigengrau mark render; both columns, sleep, wake (+rise timer), full screen, charity/visitor/legal foot, screen off, dawn note and the kind-line edit button render only in tingle (78% columns as before). New status stack top-left (closed only): guided night status, SLEEP / Milky Way countdown (tap for its controls, can wake up from there), "rising · m:ss" while wake rises. KindLine takes editable prop.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; closed + open; overlap check (none visible; phone foot bbox under mark is scrolled/clipped content); SLEEP started in tingle shows countdown closed and can be stopped there; double-tap switches; mark tap shows about
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Overlays.tsx

## Iteration 13 — Round 237: both side links always on screen
- **Commit**: 5acd020 (base; changes on top)
- **Date**: 2026-12-02T10:36:14Z
- **Changes**: SideSwitch.tsx now exports SideLinks: "SLEEPLESS MODES" top-left (testID side-link-sleepless, wrapper side-switch-sleepless) and "MORNING MODES" top-right (side-link-morning, wrapper side-switch), TITLE style, never fade (Scaled layer above controls/sleep overlay). Current side: brighter text + short soft underline (`*-current`), tapping it does nothing; tapping the other calls goSide. Bright skies (morning modes + phosphenes): dark letters with stacked light halo. Night column (tingle) moved to top+92; status stack moved to top+96, only rendered when a status runs, with a dark backing box on bright skies. Old testIDs safety-stop-button / morning-sleep-button are gone.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; tingle open + closed; no collisions (SLEEP panel inside the night column is expected)
- **Files modified**: mobile/src/components/SideSwitch.tsx, mobile/app/index.tsx

## Iteration 14 — Round 237 correction: side links open that side's options, identical slim white
- **Commit**: 5acd020 (base; changes on top)
- **Date**: 2026-12-02T10:52:44Z
- **Changes**: SideSwitch.tsx: SideLinks({open, bright, onTap}); both links identical slim white TITLE (weight 300, rgba(255,255,255,0.92)), bright skies only a very soft shadow; no current highlight/underline/dark letters; `*-open` marker view when that side's options are open. index.tsx: optsSide state (night|morning|null) mirroring web Stage.js tapSide: closes tingle, same side toggles, other side opens + goSide fade; resets whenever the side changes otherwise (double-tap explicitly clears, sun sync/guided via effect on side). Opts shows only the current side's column at 78% (no heading, no charity foot, no sleep/wake corners); controls don't fade while open. Sides.tsx: heading prop (List title hidden when opened from a link; tingle keeps headings). Status stack moved out of the fading controls layer (never fades), hidden only while the night column is shown (the column carries the SLEEP panel / guide status).
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; opts open/closed; tingle open/closed; tap again hides; link from tingle closes tingle and switches; double-tap closes opts; SLEEP countdown readable at opacity 1 after idle
- **Files modified**: mobile/src/components/{SideSwitch,Sides}.tsx, mobile/app/index.tsx
- **Web files referenced**: frontend/src/Stage.js, frontend/src/App.css (uncommitted Round 237 diff)

## Iteration 15 — Round 239: sleep/wake back in corners, "spangle" link
- **Commit**: d93b647 (base; changes on top)
- **Date**: 2026-12-02T12:20:37Z
- **Changes**: index.tsx: large "sleep" (bottom-left) and "wake" + rise timer (bottom-right) moved out of the fading controls layer into the never-fading layer, on both sides, with tingle closed; sleep from the morning side uses goSide("milkyway") (fade). Mutual exclusion unchanged. tingle + new spangle row also never fades; on phones (ui.w < 480) the row sits at bottom+114 above the corners and the tingle/option columns end at bottom+154 (iPad unchanged: row bottom+56, columns +118). Tingle.tsx: SpangleButton (same style as tingle, lit while Eyelid Hallucinations is on) -> setIndex(eyelid) at night, goSide("eyelid") from morning.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; bbox overlap check clean (incl. sleep grown x8); spangle from morning -> night side Eyelid; wake during Milky Way leaves it and rises
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Tingle.tsx
- **Note**: Round 239 not yet in requirements.md and not built on the website at time of work; implemented from the request text

## Iteration 16 — Round 241: tingle removed, "spangled"
- **Commit**: 514f491 (base; changes on top)
- **Date**: 2026-12-02T13:17:03Z
- **Changes**: index.tsx: tingle state/button removed; options only from the mode links (one side at a time, 78%, no heading) and now end with the charity spotlight, visitor count and legal & privacy (NeutralFoot) on both sides. Things that lived only behind tingle re-homed: full screen pill shows at top centre while options are open; "sunrise in" DawnNote at the end of the night options; kind-line edit while options are open; 303 reveal (was long-press on the hidden list heading) = long-press on the "SLEEPLESS MODES" link. "spangled" (testID spangled-button) sits alone bottom centre between sleep and wake on all sizes (phone row back to bottom+56, columns end bottom+118); closes options and goes to Eyelid Hallucinations (fade from morning). Tingle.tsx keeps TINGLE/Zoom/SpangleButton only.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; options open/closed; bbox overlap check clean; legal link scrolls into view and opens the panel; spangled from morning -> night
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Tingle,SideSwitch}.tsx
- **Note**: Round 241 not yet in requirements.md at time of work; implemented from the request text

## Iteration 17 — Round 242: "spangle" again; sleepless options open on arrival
- **Commit**: b113666 (base; changes on top)
- **Date**: 2026-12-02T13:59:40Z
- **Changes**: index.tsx optsSide starts as "night" (sleepless options open, never fading, until tapped closed or the side changes). Tingle.tsx: label/testID back to "spangle" / spangle-button.
- **Checked**: 390x844, 1024x1366, 1366x1024; open on arrival, opacity 1 after 12 s; picking a mode keeps it open; link closes/reopens; morning closes night options; overlap check clean
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Tingle.tsx

## Iteration 18 — full screen pill reads "fulfill"
- **Commit**: b113666 (base; changes on top)
- **Date**: 2026-12-02T14:01:52Z
- **Changes**: index.tsx: Pill label always "fulfill", icon always maximize; ui.tsx pillActive = soft warm glow (border + shadow) instead of dark red fill (Pill only used here)
- **Checked**: 390x844, 1024x1366; on/off keeps "fulfill", glow on
- **Files modified**: mobile/app/index.tsx, mobile/src/components/ui.tsx

## Iteration 19 — Round 243: "more" holds charity, visitor count, legal
- **Commit**: 20ed741 (base; changes on top)
- **Date**: 2026-12-02T14:11:42Z
- **Changes**: Controls.tsx MoreFoot: a "more" Chip (more-horizontal icon, testID more-button) at the end of each side's options; opens a small transparent Modal panel (testID more-panel, backdrop more-backdrop) anchored to the chip via measureInWindow, laid out inside Scaled (phone points), below the chip when >260 pt room else above, left-aligned at night / right-aligned in the morning; holds NeutralFoot unchanged; legal closes the panel then opens the legal sheet after 350 ms. Tapping more again (lands on backdrop) or outside closes. Sides.tsx: NeutralFoot/footBox replaced by MoreFoot on both sides.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; open/close by more and outside; legal opens; charity/visitor inside; no collisions with corners/spangle
- **Files modified**: mobile/src/components/{Controls,Sides}.tsx
- **Note**: Round 243 not yet in requirements.md at time of work

## Iteration 20 — Round 244: options = list + one "more..."
- **Commit**: 9e78599 (base; changes on top)
- **Date**: 2026-12-02T14:25:33Z
- **Changes**: Sides.tsx: NightSide/WakeSide take part="list"|"more". list = mode list + "more..." Chip (testID more-button) + running statuses (guide status, SLEEP countdown, stop drifting) under it; more = all chips (sleep, dream, hum, moon sync + phase, drift, drip, night notes, screen off, wake rising at, keep this dream, 303) wrapped in rows, guided night, NeutralFoot (charity, visitor count, legal). index.tsx: nightProps/wakeProps shared; moreOpen state (closes on side/options change); panel (testID more-panel, solid dark) docked at top+92 over the side's column (left at night, right in morning), width min(w-24,400), maxHeight to bottom+118 so it clears sleep/wake/spangle, ScrollView + Zoom 78%; DawnNote at its end on the night side; full-screen transparent backdrop (more-backdrop) above everything closes it (also when tapping "more..." again). Not a Modal, so Sheets (drip, notes, legal, guide, alarm) and screen off open over it. Controls.tsx: Round 243 MoreFoot removed.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; all items fully inside the panel; no overlap with corners/spangle/links/fulfill; open/close via more and outside; hum, dream slider, drip, legal, screen off work; SLEEP countdown under the list
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Sides,Controls}.tsx
- **Note**: Round 244 not yet in requirements.md at time of work

## Iteration 21 — choosing Eigengrau shows the about text
- **Commit**: 9e78599 (base; changes on top)
- **Date**: 2026-12-02T14:31:12Z
- **Changes**: index.tsx pick(): Eigengrau also calls setAboutN(Date.now()) (same 2.5 s in / 20 s / 2.5 s out). AboutText gets optional beside {left, top, small}: with the night list open it sits right of the column (left-aligned, 15/23 on phones) instead of across the screen. Mark unchanged.
- **Checked**: 390x844: text beside the list, no overlap, fades by ~26 s, mark still shows it
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Overlays.tsx

## Iteration 22 — labels: "awake", both side links "MODES"
- **Commit**: 9e78599 (base; changes on top)
- **Date**: 2026-12-02T14:40:24Z
- **Changes**: Controls.tsx AwakeCorner label "awake" (testIDs unchanged). SideSwitch.tsx Link shows label "modes" on both sides; accessibility names keep "sleepless modes" / "morning modes"; behaviour unchanged.
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; overlap check clean; left opens night, right opens morning
- **Files modified**: mobile/src/components/{Controls,SideSwitch}.tsx

## Iteration 23 — "awake" (and the alarm) brings up the morning side
- **Commit**: 9e78599 (base; changes on top)
- **Date**: 2026-12-02T14:43:26Z
- **Changes**: index.tsx toMorning(): goSide("morning") from the night side (fade; leaves Milky Way), else leaveMilkyway(); used by the awake corner (when turning on) and the alarm callback (after setSleepOn(false)). Rise unchanged (engine master ramp over the new mode's sound).
- **Checked**: 390x844: from night -> fade to good morning + rising; from morning -> rise only; sleep stops awake; awake during Milky Way -> morning + rising, sleep panel gone. Alarm path shares the same code (not waited for live).
- **Files modified**: mobile/app/index.tsx

## Iteration 24 — full screen pill reads "pillfill"
- **Commit**: 53427c7 (base; changes on top)
- **Date**: 2026-12-02T16:10:46Z
- **Changes**: index.tsx Pill label "pillfill" (glow while on unchanged)
- **Checked**: 390x844, 1024x1366, 1366x1024; fits, no overlap, stays "pillfill" on/off
- **Files modified**: mobile/app/index.tsx, mobile/src/components/ui.tsx (comment)

## Iteration 25 — "pillfill" heartbeat glow while full screen is on
- **Commit**: ac91a9d (base; changes on top)
- **Date**: 2026-12-02T17:45:56Z
- **Changes**: ui.tsx Heartbeat: warm fill layer inside the active Pill, opacity 0.03 -> 0.14 (450 ms ease-out) -> 0.03 (950 ms), looping = one beat every 1.4 s (~0.7/s); unmounts when full screen is off
- **Checked**: 390x844 sampled opacity: 2 soft peaks in 3 s, range 0.03-0.14; gone when off
- **Files modified**: mobile/src/components/ui.tsx

## Iteration 26 — Round 247: NHS link moves inside "more..."
- **Commit**: 2c4109c (base; changes on top)
- **Date**: 2026-12-02T19:04:49Z
- **Changes**: Sides.tsx: NHS link removed from List; NhsLink(activeId) rendered in both sides' part="more" (after the chips); same LinkText/url/testID nhs-mode-link. Morning modes currently have no NHS entry in data.ts, so none shows there.
- **Checked**: 390x844, 1024x1366, 1366x1024; not under the list; inside the panel for Sleep Paralysis; opens as before
- **Files modified**: mobile/src/components/Sides.tsx
- **Note**: Round 247 not yet in requirements.md at time of work

## Iteration 27 — Round 248: spangle removed, "fulfill" again
- **Commit**: 74a5807 (base; changes on top)
- **Date**: 2026-12-03T03:32:54Z
- **Changes**: index.tsx: spangle row removed (rowBottom/tingleWrap gone); Pill label "fulfill" (heartbeat unchanged, testID fulfill-heartbeat); options column width = min((w-36)/2, colW*0.78) on every screen (was double-wide in iPad landscape, left over from list+controls). Tingle.tsx: SpangleButton + styles removed (keeps TINGLE, Zoom).
- **Checked**: 390x844, 1024x1366, 1366x1024; night + morning; no spangle, Eyelid still in list, overlap check clean, fulfill + heartbeat on
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Tingle,ui}.tsx

## Iteration 28 — Round 249: opens on Eyelid Hallucinations; 50 paintings
- **Commit**: 74a5807 (base; changes on top)
- **Date**: 2026-12-03T03:46:56Z
- **Changes**: index.tsx initial index = eyelid (night options still open on arrival; Eigengrau pick still shows about). src/visual/visualHtml.ts regenerated from the website (tools/visual: build.sh visual.js visual.bundle.js && node gen.js; esbuild reinstalled in /tmp/bundler) -> NAMES now 50 (rel1..rel50), timings unchanged (H=6500 shown + j=3500 blend = 10 s, inward drift 1.12->1.26). Only frontend change among bundled files since 4ce05da was eyelid.js NAMES.
- **Paintings are NOT bundled**: loaded at run time from ${EXPO_PUBLIC_BACKEND_URL}/eyelid/relN.jpg (WebView baseUrl = site, same origin). App size +~0.3 KB. The 20 new JPEGs (~3.5 MB) download on demand, one at a time.
- **Preview limitation**: the preview server sends Cross-Origin-Resource-Policy: same-origin, so the Expo WEB preview (iframe srcdoc on the .expo subdomain) cannot load any painting (black Eyelid, always so). Verified rotation by serving the generated visual page same-origin locally with Playwright at 20x clock: all 50 shown, all 20 new seen, no repeat in a row.
- **Live site**: eigengrau.life/eyelid/rel35.jpg returned text/html (new paintings not published yet) -> needs Republish before an App Store build pointing at the live site shows them.
- **Files modified**: mobile/app/index.tsx, mobile/src/visual/visualHtml.ts

## Iteration 29 — Round 250: Eyelid painting names surface faintly
- **Commit**: 961805a (base; changes on top)
- **Date**: 2026-12-03T03:54:33Z
- **Changes**: tools/visual/gen.js now (a) exports EYELID_NAMES parsed from /app/frontend/src/eyelid.js NAMES and (b) adds an app-side WATCH script before the website bundle that wraps CanvasRenderingContext2D.drawImage, notices the first frame a new /eyelid/relN.jpg is drawn (ignores the outgoing one; resets after 1 s without eyelid draws) and posts {t:"painting", n}. visualHtml.ts regenerated (website bundle unchanged). Overlays.tsx PaintingName: serif italic 13, pearl, opacity 0 -> 0.34 (1.6 s) hold 2.4 s -> 0 (1.8 s) = 5.8 s, top centre between the MODES links (top+64, left/right 84), only in eyelid and not while SLEEP. index.tsx: painting state from Visual onMessage.
- **Checked**: local same-origin harness at 20x clock: names in painting order, every 10 s, ~3.5 s before each is fully in. Preview (posted message): 390x844, 1024x1366, 1366x1024 caption clear of list/links/fulfill/corners/mark; faded by ~6.7 s; hidden in other modes.
- **Files modified**: mobile/tools/visual/gen.js, mobile/src/visual/visualHtml.ts, mobile/src/components/Overlays.tsx, mobile/app/index.tsx

## Iteration 30 — Round 251: opens on Eigengrau; Eyelid 2nd; 23 s paintings
- **Commit**: 1832611 (base; changes on top)
- **Date**: 2026-12-03T04:34:37Z
- **Changes**: index.tsx initial idx("eigengrau"). data.ts EFFECTS: eyelid moved right after eigengrau (list + dream cycle follow EFFECTS order; mirrors website effects.js). visualHtml.ts rebuilt from the website's working copy (eyelid.js HOLD 19500 + FADE 3500 = 23 s, LIFE derived so the drift spans the longer life). The website also now paints each name on the canvas (its Round 250, right side ~58% height): gen.js WATCH wraps fillText to skip exactly those names, so only the app's top-centre PaintingName shows.
- **Checked**: local same-origin harness 20x: names every 23.0 s, website canvas name suppressed. Preview 390x844, 1024x1366, 1366x1024: opens on Eigengrau with options open; order Eigengrau, Eyelid, Insomnia.
- **Files modified**: mobile/app/index.tsx, mobile/src/data.ts, mobile/tools/visual/gen.js, mobile/src/visual/visualHtml.ts

## Iteration 31 — Round 252: about text once on first open
- **Commit**: 1832611 (base; changes on top)
- **Date**: 2026-12-03T04:36:44Z
- **Changes**: index.tsx: on mount, storage key "eigengrau-about-shown" (AsyncStorage); if unset -> setAboutN(Date.now()) (same 2.5 s in / 20 s / 2.5 s out) and store true. Mark and choosing Eigengrau unchanged. Beside-the-list placement keeps it readable with the options open on arrival. App painting name stays top centre (website's canvas copy still suppressed).
- **Checked**: 390x844, 1024x1366, 1366x1024: first open shows it beside the list and stores the flag; second open doesn't; mark still shows it
- **Files modified**: mobile/app/index.tsx

## Iteration 32 — Round 253: "wait" mutes all sound; music on open
- **Commit**: fc486a0 (base; changes on top)
- **Date**: 2026-12-03T09:16:39Z
- **Changes**: index.tsx: useStored "eigengrau-wait"; ModeItem "wait" (big 25, orange, testID wait-button, a11y "wait: silence all sound. tap again to bring it back.") centred at bottom+54 in the never-fading layer; engine.setMuted(wait). Engine start on mount now reads "eigengrau-wait" first (setMuted before start) so a waiting phone never blips; native starts with no tap, web still needs a first tap (browser autoplay rule). ui.tsx ModeItem: optional a11y + glow (warm text shadow while active).
- **Checked**: 390x844, 1024x1366, 1366x1024: no overlap with sleep (incl. grown x8), awake + rise line, mark; a11y label; glow on; never fades; remembered across reopen; off again
- **Files modified**: mobile/app/index.tsx, mobile/src/components/ui.tsx

## Iteration 33 — Round 254: "fulfill" -> "keep" at the bottom
- **Commit**: 2398f66 (base; changes on top)
- **Date**: 2026-12-03T14:05:12Z
- **Changes**: index.tsx: top-centre fulfill Pill removed (Pill import + st.top gone). ModeItem "keep" (big 25 orange, testID keep-button, a11y "keep: fill the whole screen. tap again to return.") right of "wait" in the never-fading row (gap 6), toggles full; ui.tsx ModeItem beat prop renders the Heartbeat (testID keep-heartbeat) while active. Phones (ui.w < 480): the wait+keep row sits at bottom+122, above the sleep/awake corners (no room between them); option column / more panel end at bottom+168. iPad: row at bottom+54 between the corners, columns +118.
- **Checked**: 390x844, 1024x1366, 1366x1024: no overlap with wait, sleep (incl. grown), awake + rise line, mark, column; a11y; heartbeat 0.03-0.14 while on; never fades
- **Files modified**: mobile/app/index.tsx, mobile/src/components/ui.tsx

## Iteration 34 — Round 255: wait fade, keep awake, lighter Eigengrau
- **Commit**: 7daeb09 (base; changes on top)
- **Date**: 2026-12-03T14:18:06Z
- **Changes**: engine.ts: hush ramp (cosine-eased) multiplies every layer + drip; setMuted(on, instant) fades out over 4.5 s / in over 4 s from the current level (smooth reversal); instant only when opening with wait already on. index.tsx: initial setMuted(w, true); expo-keep-awake (~58.0.3, yarn) activateKeepAwakeAsync("eigengrau-keep") while full/"keep" is on, deactivate when off. visualHtml.ts rebuilt from the website working copy: Eigengrau grey back to 7 + breathe + rand*9 (pre-Round-162). The app never had the website's DroneShade / --drone brightness, so nothing else darkens Eigengrau (css.txt has no drone rules).
- **Note**: /tmp/bundler + /tmp/rec are wiped on container restart; recreate (yarn add esbuild in /tmp/bundler; cp visual.js css.txt /tmp/rec) before build.sh + gen.js.
- **Checked** (390x844 preview): hush 1 -> 0 over ~4.5 s and 0 -> 1 over ~4 s, mid-fade reversal without a jump, reopen with wait on = 0 at once; keep on/off no errors; Eigengrau canvas mean grey 13.6/255 with visible grain
- **Files modified**: mobile/src/audio/engine.ts, mobile/app/index.tsx, mobile/package.json (+ yarn.lock), mobile/src/visual/visualHtml.ts

## Iteration 35 — Round 256: finer, lighter Eigengrau
- **Commit**: ccafa2b (base; changes on top)
- **Date**: 2026-12-04T13:08:36Z
- **Changes**: visualHtml.ts rebuilt from the website's effects.js (eigengrauFine: own 192 px single-pixel grain tile, 10.5 + breathe + rand*10, new random offset every frame; shared grey unchanged for other modes). No app code changes.
- **Checked** (390x844 preview): Eigengrau mean ~18 -> 17.9, neighbour-pixel diff 3.4 (single-pixel grain), ~90% of pixels change each frame, 60 fps; Insomnia 13.2 / Apnoea 11.1 / RBD 13.0 with coarse grain, 60 fps
- **Files modified**: mobile/src/visual/visualHtml.ts

## Iteration 36 — Round 258 items 1 + 3: grain breathing, wait breath glow
- **Commit**: 895e232 (base; changes on top)
- **Date**: 2026-12-04T13:47:10Z
- **Changes**: visualHtml.ts rebuilt from the website's effects.js (eigengrauFine: 8 s breath, dens 0.6-1.0, amp 7-11 around 15.5). ui.tsx ModeItem glow -> BreathGlow: glowing copy of the word (#f08a3c + text shadow) over the label, opacity = lift (0<->1, 3.5 s ease) x breath (1 <-> 0.57, 7 s loop, native driver); breath stops (steady) when AccessibilityInfo reduce motion is on (listens for changes). Wrapper View only when glow (list names unaffected).
- **Checked** (390x844 preview): grain strength 3.4 <-> 7.4 over ~8 s, mean 16.8-19.2; glow 0 -> ~0.65 in ~3 s, breathes 0.57-1.0 over 7 s, off -> 0 in ~3.5 s; morning side same
- **Files modified**: mobile/src/components/ui.tsx, mobile/src/visual/visualHtml.ts

## Iteration 37 — Round 259: NHS link always on screen
- **Commit**: 01b9e7e (base; changes on top)
- **Date**: 2026-12-04T18:44:40Z
- **Changes**: Sides.tsx: NhsLink exported with size prop; removed from both "more..." panels; rendered right under each side's mode list (size 17 inside the 78% column, ~13 visual). index.tsx: status stack (never fades, top-left at top+96) now also shows when the playing mode has an NHS entry, with NhsLink (14) first and running statuses below it; hidden while the night list is open (then the link is under the list).
- **Checked**: 390x844, 1024x1366, 1366x1024, Sleep Paralysis: list open -> under the list above "more...", list closed -> under the top-left MODES, visible 0.85 after idle, not in more panel, no overlaps; with SLEEP running the countdown sits below it
- **Files modified**: mobile/src/components/Sides.tsx, mobile/app/index.tsx

## Iteration 38 — Rounds 260–264 mirrored from the website
- **Commit**: 01b9e7e (base; changes on top)
- **Date**: 2026-12-05T02:50:20Z
- **260 sky arc**: new src/components/SkyArc.tsx (react-native-svg 15.16.0 via yarn): dotted quadratic arc (white 0.13, 0.35 on bright) at top+40, width w-168, height 22, between the MODES links; sun 10 px warm dot by day, moon 12 px SVG phase face by night (lag = age/SYNODIC days), placed by arcPlace (port of SkyArc.js), 0.3 opacity below horizon; re-placed every 60 s; pointerEvents none; a11y label like the website.
- **261**: useSky.ts rewritten: timezone-derived coords (tzCoords port, no expo-location / no pop-up), sunState(now), arcPlace, always-on useSunSync (first tick only records; flips side at the next sunrise/sunset, manual MODES switch holds), useMoon (phase only). Arrival on Eigengrau with night options open. MoonVeil = 0.45*(1-lit) for night modes except Eigengrau. Big Eigengrau moon message no longer sent. SunSyncControl removed; DawnNote() uses new sunState, shown under the night list.
- **262**: EFFECTS/MORNING_MODES drop openwindow/kettle/walk (+ their m4a files and engine requires; sound assets 16 -> 14 MB). Drift, drip, night notes (NotesDrift, NotesPanel, notes fetch), morning "more..." and morning dream removed. visualHtml.ts rebuilt from the website (Dreaming glimpses without notes / removed modes).
- **263**: src/hooks/useJourney.ts (port of Journey.js): milkyway -> 13 sleepless -> 6 morning, 2 min each, morning crossing via goSide fade, rests on madeit; stops on pick / sleep / awake / tapping again / any mode change. "rotate" ModeItem (glow) between wait and keep, a11y "rotate: drift through every mode, from sleep to you made it".
- **264**: night "more..." gone with SLEEP timer chip + SleepNight/sleep fade, dream rotate, hum (off, as website), wake rising at chip, guided night, keep this dream, 303 layer, screen off, visitor count. Controls.AboutLinks (charity spotlight + legal & privacy) as children of AboutText (box-none, unmounts after its 25 s so nothing invisible stays tappable). Milky Way countdown + NHS + rising status remain in the status stack / under the list. AFX/Mayday unlock still by long-pressing the left MODES link.
- Bottom row wait/rotate/keep share one brightBox on bright skies (readability).
- Removed files: NotesPanel.tsx, useDrift.ts, useCycles.ts, dreamJournal.ts, 3 morning m4a. Stage (app/index.tsx) rewritten (~240 lines, no fading layer needed any more).
- **Checked**: 390x844, 1024x1366, 1366x1024, night + morning, list open/closed: no overlaps; morning list = 6 ending You Made It; no more-button; legal opens from about links; rotate starts on sleep, picking stops it; journey order verified; noon sun f≈0.52 up, midnight moon.
- **Not done / notes**: Google sign-in is no longer reachable in the app (only drip/notes used it); expo-location dependency and its App Store usage string left in place (App Store settings untouched) though nothing requests location now.

## Iteration 39 — Round 265: App Store permissions tidy-up, rotate pace
- **Commit**: aa8be1c (base; changes on top)
- **Date**: 2026-12-05T02:55:27Z
- **app.json (allowed this round only)**: removed NSLocationWhenInUseUsageDescription, NSPhotoLibraryAddUsageDescription, android ACCESS_COARSE_LOCATION, the expo-location plugin; yarn remove expo-location. Kept name eigengrau, slug, bundle ID life.eigengrau.app, icon, UIBackgroundModes audio, supportsTablet true, ITSAppUsesNonExemptEncryption false, WAKE_LOCK + foreground media service (audio / keep awake). expo-sharing / expo-file-system left installed (unused, no permissions).
- **Rotate pace**: Controls.RotateCorner (rotate ModeItem + quiet "N min each" line -> Sheet with 1/2/3/5 min pills); useStored "eigengrau-rotate-mins" (default 2); useJourney takes mins and reads it when each mode's timer starts (mid-journey change applies from the next mode). Row items align top; option columns end at bottom+196 on phones, +136 on iPad.
- **Checked**: npx expo export --platform ios --no-bytecode OK (1972 modules; the Hermes bytecode step can't run on this machine's CPU); expo config shows only audio background mode + encryption flag in iOS infoPlist. 390x844 / 1024x1366 / 1366x1024 night + morning: no overlaps; pace sheet opens, choosing 5 shows "5 min each", stored, kept after reopen.
- **Files modified**: mobile/app.json, mobile/package.json (+yarn.lock), mobile/app/index.tsx, mobile/src/components/Controls.tsx, mobile/src/hooks/useJourney.ts

## Iteration 40 — Round 266: "keep" reads "full screen"
- **Commit**: 571b047 (base; changes on top)
- **Date**: 2026-12-05T13:44:09Z
- **Changes**: index.tsx keep ModeItem label "full screen", a11y "full screen: fill the whole screen. tap again to return." (testID keep-button, heartbeat + keep-awake unchanged)
- **Checked**: 390x844 (row 36-354 px, one line), 1024x1366, 1366x1024; night + morning; no overlaps
- **Files modified**: mobile/app/index.tsx

## Iteration 41 — Round 267: pause, rotate modes, sleep countdowner, awake alarm line
- **Commit**: 571b047 (base; changes on top)
- **Date**: 2026-12-05T13:52:40Z
- **Changes**: "wait" -> "pause" (a11y "pause: silence all sound. tap again to bring it back."), "rotate" -> "rotate modes". Controls.SleepCorner: "sleep countdowner" (testID mode-list-item-milkyway) + quiet "N min" line -> Sheet slider 5-180 step 5 (sleep-site-fade-mins, default 60); no longer grows per tap (trim still quieter per tap). AwakeCorner: second quiet line "alarm off" / "alarm HH:MM" (awake-alarm-line) opens the wake sheet (alarm setter already there, stored sleep-site-awake-alarm). Alarm callback also lifts pause. Countdown end now = engine.rampOut(0, 20) with the player kept running silently (setMode no longer null), restored with rampOut(1, 2) on leaving Milky Way unless awake is rising — keeps iOS background audio session alive so the alarm can fire while locked.
- **Layout**: pause/rotate modes/full screen row always above the corners (bottom+138; 22 px on phones, 25 elsewhere), sleep corner bottom+54 (clear of the mark), option columns end at bottom+214.
- **Checked**: 390x844, 1024x1366, 1366x1024 night/morning/sleep running: no overlaps or off-screen; sleep sheet + stored 90; alarm 1 min ahead with pause on fired: pause lifted, morning fade, out 0.034 rising; simulated countdown end out 0 with layer alive, leaving Milky Way -> 1. iOS export --no-bytecode OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx

## Iteration — Round 267 addition (pause music, set alarm)
- **Commit**: 571b04768495011ced7dea99732011ad18aeb07c
- **Date**: 2026-12-05T14:10:52Z
- **Changes**: "pause" -> "pause music" (a11y "pause music: silence all sound. tap again to bring it back."). AwakeCorner: label "set alarm" (testID awake-button), tap opens the alarm sheet (title "set alarm"); old tap-to-rise-now removed (onToggle/disabled props gone). Lines under it: "alarm off"/"alarm HH:MM" then "rise over N min" (or "rising · mm:ss"). Sheet gains "stop rising" while an alarm rise runs. Active glow when an alarm is set or rising. Phone row font = min(22, floor(w/20.5)) and row gap 0 so the three words fit at 390.
- **Checked**: 390x844, 1024x1366, 1366x1024: no overlaps/off-screen; sheet opens and sets/clears; iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx

## Iteration — Round 268 (sky arc sundial)
- **Commit**: 571b04768495011ced7dea99732011ad18aeb07c
- **Date**: 2026-12-05T14:15:44Z
- **Changes**: useSky: arcPlace replaced by dialPlace(now) (sunrise/sunset events from device timezone, polar fallback 06/18 local): day x = 1-f (right at sunrise -> left at sunset), night x = f (left at sunset -> right at sunrise), y = 4f(1-f); sun 0..1 eased over an 8-min window centred on each sunrise/sunset. SkyArc: moon (real phase, lit swelling to a full disc) cross-fades into the warm sun disc (size 12->10, glow grows), ticks every 2 s while morphing, else 60 s; testID sky-sun when sun>=0.5 else sky-moon.
- **Checked**: simulated (Date.now override) sunrise/noon/sunset/midnight at 390x844, 1024x1366, 1366x1024: sunrise x=1.00, noon 0.50 top, sunset 0.00, midnight moon 0.51, 06:00 moon 0.89; morph layers blend; no clash with MODES links (>=7 px gap) or NHS. iOS export OK.
- **Files modified**: mobile/src/hooks/useSky.ts, mobile/src/components/SkyArc.tsx

## Iteration — Round 269 (instant first-open about text)
- **Commit**: 571b04768495011ced7dea99732011ad18aeb07c
- **Date**: 2026-12-05T14:17:44Z
- **Changes**: AboutText gains `instant` (starts at opacity 1, no 2.5 s fade-in). index: aboutFirst state set with the first-open storage check; that showing renders in its own Scaled above the 7 s welcome-fade Lift; later showings (mark tap / choosing Eigengrau via showAbout) fade in as before. Music: engine.start() runs straight after the stored-pause read; only the usual ~2 s layer swell, no delay.
- **Checked**: cleared storage -> about-copy opacity 1 above the welcome fade; second open none; mark tap fades in.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Overlays.tsx

## Iteration — Round 272 (app mirrors website Rounds 270–271)
- **Commit**: 699cbc54b812f4fa6f5420b66765ebe69a2ef27c
- **Date**: 2026-12-05T17:20:12Z
- **Web reference**: git diff 7be0525..699cbc5 -- frontend/ (Journey.js JourneyEnd/onEnd, Stage.js NowSleepLink toggle, ModeList.js label)
- **Changes**: "sleep countdowner" -> "sleep countdown" (label, sheet title, a11y on/off); second tap leaves Milky Way (countdown off); per-tap trim (nsClicks/NS_MAX) removed so size and volume stay. useJourney: JOURNEY no longer starts with milkyway (starts Eigengrau), stays on You Made It for its pace then onEnd. Overlays.JourneyEnd: black veil + engine.rampOut(0,12) over 12 s above everything; tap (armed after 1.5 s) -> rampOut(1,2) and veil fades 2 s. Wake alarm also lifts the veil. Rotate a11y text updated. Test hooks: globalThis.__journeyMs / __journeyFadeSecs. Location ask (Round 270) not mirrored: app keeps timezone-only (Round 265 removed location permission).
- **Checked**: label/a11y toggle, button width unchanged across taps, slider drag 60->140 min, rotate path eigengrau..You Made It without Milky Way, veil+sound fade together to 0, tap restores out=1. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx, mobile/src/components/Overlays.tsx, mobile/src/hooks/useJourney.ts

## Iteration — Round 273 (sundial location; renames NOT done)
- **Commit**: f5988737221ca82903e7589dca51431ec5b6a5a9
- **Date**: 2026-12-05T17:28:11Z
- **Note**: requirements.md has no Round 273 section (ends at 272); user skipped the question, so only the location request was built (mirrors website Round 270 askLocation); the "three renames" are unknown and not applied.
- **Changes**: yarn add expo-location@~58.0.18 (58.0.24). app.json (permissions only): iOS NSLocationWhenInUseUsageDescription "Place the sun and moon over your own sky", Android ACCESS_COARSE_LOCATION. useSky: LAT/LNG mutable; askLocation(done) loads stored "lat,lng" (eigengrau-sun-here), asks once on first open (eigengrau-location-asked), low-accuracy fix rounded to 2 dp, stored; declined/unavailable keeps timezone coords. SkyArc calls it on mount and re-renders.
- **Checked**: no permission -> timezone (noon UTC sun x 0.50); granted New York -> moon x 0.98 + "sunrise in 0h 13m", stored and reused on reopen. iOS export OK.
- **Files modified**: mobile/src/hooks/useSky.ts, mobile/src/components/SkyArc.tsx, mobile/app.json, mobile/package.json, mobile/yarn.lock

## Iteration — Round 273 renames
- **Commit**: f5988737221ca82903e7589dca51431ec5b6a5a9
- **Date**: 2026-12-05T17:30:14Z
- **Changes**: "rotate modes" -> "rotate through modes" (label, a11y on/off, pace sheet title, journey-end tap label); "pause music" -> "pause mode" (a11y "pause mode: silence all sound. tap again to bring it back."); "full screen" -> "full screen mode" (a11y "full screen mode: fill the whole screen. tap again to return."). Phones (w<480): bottom row wraps (flexWrap, centered, maxWidth w-12) to pause mode + rotate through modes / full screen mode; mode columns end at bottom+262 (214 elsewhere).
- **Checked**: 390x844, 375x667, 1024x1366, 1366x1024 night+morning: each label on one line, no overlaps/off-screen. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx, mobile/src/components/Overlays.tsx

## Iteration — Round 276
- **Commit**: 453fc209fd0528c3cb7a930191ee0f74ff2f4b3f
- **Date**: 2026-12-05T18:42:11Z
- **Web reference**: frontend/src/Journey.js JourneyEnd goodnight line, App.css .journey-goodnight
- **Changes**: "pause mode" -> "paused mode" (label + a11y). pick(): any non-Eigengrau mode clears the about text (setAboutN(0)); Eigengrau still shows it; sleep countdown tap also clears it. JourneyEnd: centred line "goodnight. the dark is gentle, and it is yours." (sans 300, 17/15 px, rgba(214,212,226,0.5)), opacity delay 4 s then 6 s ease-in-out, inside the veil so it leaves with the dark on tap; tap label reads the line.
- **Checked**: Insomnia tap closes about, Eigengrau reopens, sleep closes; line opacity 0 until 4 s, rises to 1 by ~10 s, colour 50% grey; tap removes veil+line. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Overlays.tsx

## Iteration — Round 280 "App Sleepwalking Match" (mirrors website Rounds 278–279)
- **Commit**: 4be305391d077cef04f728bb87690a58dc777b0d
- **Date**: 2026-12-05T20:24:40Z
- **Web reference**: git diff d166b46..4be3053 -- frontend/ (sleepwalking.js doors game + public/sleepwalk/sw1-5.jpg, Awake.js armed/waiting, Stage.js alarm-dim, effects.js no dreaming)
- **Changes**: visualHtml.ts rebuilt (bundler re-created in /tmp/bundler + /tmp/rec; website sleepwalking doors, no dreaming). tools/visual/visual.js: new "point" message dispatches a pointerdown at (x,y) to the website's own pointer listener. index: stage-tap-layer onPressIn sends point when id === sleepwalking; AlarmDim (black, 8 s ease) under the controls while awake.waiting; sleep-exit ramp skipped while waiting. useAwake: armed (set this session) -> waiting = armed && alarm && !on; rampOut(0,8) on wait, rampOut(1,3) on clear; rise from FLOOR as before. Dreaming removed: data.ts EFFECTS + GUIDE, engine SOUNDS, assets/sound/dreaming.m4a deleted, guide copy. Paintings load from SITE/sleepwalk/swN.jpg (same as Eyelid).
- **Checked**: night list ends Sleepwalking -> Sleep (no Dreaming); taps register over doors 0/1/2; figure reaches door and restarts with new target (8x speed); sw1-5 requested; alarm set -> dim 0.13/0.66/1.0 and out 0.77/0.4/0.02 at ~1/4/9 s; clear -> dim 0, out 1. iOS export OK.
- **Known**: website's phone door layout (xs .46/.67/.88, dw 132) overlaps doors and sits partly behind the bottom controls at 390 wide; mirrored as-is.
- **Files modified**: mobile/app/index.tsx, mobile/src/hooks/useAwake.ts, mobile/src/components/Overlays.tsx, mobile/src/components/Panels.tsx, mobile/src/data.ts, mobile/src/audio/engine.ts, mobile/src/visual/visualHtml.ts, mobile/tools/visual/visual.js, mobile/assets/sound/dreaming.m4a (deleted)

## Iteration — Round 280 follow-up (Sleepwalking doors layout + footsteps)
- **Commit**: d9f1239884c7145fccdc7924835e7b508a687e8c
- **Date**: 2026-12-05T20:46:23Z
- **Web reference**: frontend/src/sleepwalking.js working copy (compactBox/doorsFor, nearest-door hits, footstep), App.css Round 280
- **Changes**: tools/visual/build.sh aliases @/audio -> tools/visual/appAudio.js (fake Web Audio graph that posts {t:"step", freq, peak, pan}; other audio.js exports re-exported). visual.js "layout" message builds invisible .hud-bottom button / .stage .side .hud-modes stand-ins so the website's compactBox reads the app's row top and open list rect; forces door re-place on change. visualHtml.ts rebuilt. index: rowRef/listRef measureInWindow -> sendLayout (on layout, mode change, list open/close, size); onBackTap ignores double-tap side switch in Sleepwalking; Visual "step" -> engine.step only in sleepwalking, not paused / alarm waiting. engine.step: pool of 3 players, volume = peak * out * hush, skipped when muted / not active (background). tools/visual/steps.py renders assets/sound/step_{0..2}_{0,1}.wav (website footstep, 3 cutoffs x 2 takes).
- **Checked**: 390x844, 375x667, 360x640: doors apart, bottom < row top, clear of the open list; taps -> doors 0/1/2, gap tap -> nearest; no side switch. 10 steps / 7.5 s; 0 while paused, alarm waiting, RBD. iOS export OK. No pan (expo-audio has none).
- **Files modified**: mobile/app/index.tsx, mobile/src/audio/engine.ts, mobile/src/visual/visualHtml.ts, mobile/tools/visual/{build.sh,visual.js,appAudio.js,steps.py}, mobile/assets/sound/step_*.wav

## Iteration — closing line "goodnight"
- **Commit**: d9f1239884c7145fccdc7924835e7b508a687e8c
- **Date**: 2026-12-05T20:47:24Z
- **Changes**: JourneyEnd line text -> "goodnight"; tap a11y label -> "goodnight. tap to come back". Timing/look unchanged (4 s delay, 6 s ease, 50% grey).
- **Checked**: preview opacity 0 to 4 s, ~1 by 10 s; tap clears.
- **Files modified**: mobile/src/components/Overlays.tsx

## Iteration — Round 281 (no sign-in / payments / memory; legal text)
- **Commit**: 42e2179dc03459e0d4817e7f9e273ce767a46d83
- **Date**: 2026-12-05T21:26:26Z
- **Web reference**: frontend/src/Legal.js (Round 281), Stage.js / useHiddenTriggers.js (memory, auth, payments removed)
- **Changes**: deleted src/hooks/useAuth.ts (Google sign-in, /auth/*) and src/hooks/useAccount.ts (/drip, /presence/ping visitor count); api.ts now only exports SITE (no API calls left); Controls: NeutralFoot + visitor count removed; Panels.tsx rewritten to LegalPanel only (dead GuideIntro/DripPanel gone). App never had the "memory" secret UI or a Stripe call; the acid secret stays (website keeps it). Legal text: voluntary sleep health portal, free, no donations/payments/advertising; no accounts/sign-in; settings list (sleep countdown, alarm + rise, rotate pace, paused mode, sun/moon location or timezone) kept on phone; paintings loaded from eigengrau.life (IP); no analytics/tracking/cookies of its own; UK GDPR/ICO.
- **Checked**: no /api/ requests on open and modes; legal panel renders; iOS export OK.
- **Files modified**: mobile/src/api.ts, mobile/src/components/Panels.tsx, mobile/src/components/Controls.tsx, deleted mobile/src/hooks/useAuth.ts + useAccount.ts

## Iteration — Round 283 (sleep modes / awake modes)
- **Commit**: 9b16e615422d28ca56d1ef5993d10e5d7b8c9c88
- **Date**: 2026-12-06T01:51:31Z
- **Changes**: SideSwitch labels "modes" -> "sleep modes" (left) / "awake modes" (right), same TITLE style; a11y "sleep modes: show/hide the options", "awake modes: ...". SkyArc width ui.w-168 -> ui.w-280 so the sun/moon at the arc ends stay clear beside the longer labels.
- **Checked**: 390x844, 375x667, 1024x1366, 1366x1024 at simulated sunrise/sunset: no clash, gaps 7-17 px; NHS link well below. iOS export OK.
- **Files modified**: mobile/src/components/SideSwitch.tsx, mobile/app/index.tsx

## Iteration — Round 286 (Sleepwalking removed from the app)
- **Commit**: 48c383c5172bfcbb40db022075aa2b006d2108ce
- **Date**: 2026-12-06T02:53:45Z
- **Changes**: data.ts: Sleepwalking out of EFFECTS and NHS. index: removed the Round 280 door tap forwarding, footstep handler, list/row layout measuring (sendLayout/rowRef/listRef), Sleepwalking double-tap guard, AMBIENT entry, liveRef. engine: STEPS + step() removed; assets/sound/step_*.wav deleted. tools/visual: build.sh aliases @/sleepwalking -> noSleepwalking.js (empty stand-in, since the website's effects.js still imports it); appAudio.js + steps.py deleted; visual.js "layout"/"point" handlers removed; visualHtml.ts rebuilt (no doors, figure, footsteps, paintings, AudioContext). Website files unchanged; no other visual changes since the last bundle. Parasomnia keeps its NHS "sleepwalking" link (that is Parasomnia's link).
- **Checked**: sleep list ends RBD then sleep countdown; rotate: eigengrau..rbd, morning..madeit, journey end; iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/data.ts, mobile/src/audio/engine.ts, mobile/src/visual/visualHtml.ts, mobile/tools/visual/{build.sh,visual.js,noSleepwalking.js}; deleted appAudio.js, steps.py, assets/sound/step_*.wav

## Iteration — Round 287 (options panel + quiet glow)
- **Commit**: f7bfa7a2b850f15331c2db69a9117662f47526d2
- **Date**: 2026-12-06T03:08:08Z
- **Web reference**: git diff 4fa5511^..48c383c -- frontend/src/Stage.js About.js App.css (modal-link / modal-sheet, mutual exclusion)
- **Changes**: Controls: OptionsLink ("options", uppercase spaced, bottom centre at insets.bottom+54; halo swells 0.25->1 over 4 s each way while nowSleep or an alarm is set; reduced motion = steady) and OptionsPanel (solid rgba(12,12,18,0.96) rounded panel at bottom+100, 350 ms rise-in). index: sleep countdown, paused mode, rotate through modes, full screen mode, set alarm moved into the panel (centred column, big = min(22, w/18) on phones, 24 otherwise); full-screen backdrop closes it; link toggles; opening closes the about text; showAbout closes the panel. Exclusion: sleep start clears the alarm (+ stops rotate/rise); rotate start clears the alarm (journey leaves Milky Way); alarm waiting -> journey.stop + leaveMilkyway. Mode lists now run to bottom+98. SleepCorner/AwakeCorner centred and take a big prop.
- **Checked**: 390x844, 375x667, 1024x1366, 1366x1024: controls hidden until opened, panel on screen, no overlaps inside, clear of link; closes via link and outside tap; about closes on open. Exclusion sequence and glow verified at 390. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx

## Iteration — Round 288 (short names, about fades after 13 s)
- **Commit**: d0f9bda892220c416b89d5e6256ba56edad3510e
- **Date**: 2026-12-06T11:41:18Z
- **Changes**: labels + a11y + sheet titles/help: "sleep countdown" -> "countdown", "paused mode" -> "pause", "rotate through modes" -> "cycle" (pace label "cycle pace"), "full screen mode" -> "full screen"; options link a11y and legal settings/safety wording follow. AboutText: on screen 13 s from appearing (instant first open: delay 13 s; faded-in showings 2.5 s + 10.5 s), then 2.5 s fade; onDone resets aboutN / aboutFirst so the mark and You Made It line return to normal.
- **Checked**: first open: opacity 1 for 13 s, 0.56 at 14 s, gone by 16 s; not shown on second open. Panel at 390x844, 375x667, 1024x1366, 1366x1024: new labels single line, no overlaps. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx, mobile/src/components/Overlays.tsx, mobile/src/components/Panels.tsx

## Iteration — Round 289 (sleepless modes / expand / alarm)
- **Commit**: 9268ce208108b5cbdb20b33e3958962a5fab6e65
- **Date**: 2026-12-06T12:08:41Z
- **Changes**: top-left "sleep modes" -> "sleepless modes" (label + a11y); "full screen" -> "expand" (a11y "expand: fill the whole screen. tap again to return."); "set alarm" -> "alarm" (a11y "alarm: set for HH:MM..." / "alarm: no alarm set...", sheet title); options link a11y list updated. SkyArc top insets+40 -> insets+22 (width still w-280) so the sun/moon at the arc ends clears the longer label line.
- **Checked**: 390x844, 375x667, 1024x1366, 1366x1024 at sunrise/sunset/noon/midnight: no clash, 4-6 px clear at the ends; panel labels fit, no overlaps. iOS export OK.
- **Files modified**: mobile/src/components/SideSwitch.tsx, mobile/src/components/Controls.tsx, mobile/app/index.tsx

## Iteration — Round 290 (awakened modes)
- **Commit**: 9268ce208108b5cbdb20b33e3958962a5fab6e65
- **Date**: 2026-12-06T12:11:04Z
- **Changes**: top-right "awake modes" -> "awakened modes" (label + a11y "awakened modes: show/hide the options"). No layout change needed.
- **Checked**: 390x844, 375x667, 360x640, 1024x1366, 1366x1024 at sunrise/sunset/noon/midnight: sun/moon clear of both labels (4-6 px at the ends), labels 47+ px apart, on screen. iOS export OK.
- **Files modified**: mobile/src/components/SideSwitch.tsx

## Iteration — Round 291 (AFX removed)
- **Commit**: 3c4e8d225c27c6ce1c92e80bc433ff757cccaf9e
- **Date**: 2026-12-06T12:37:10Z
- **Changes**: data.ts: AFX out of EFFECTS, ACID_MODES = ["mayday"]; index AMBIENT without afx; engine: unused 303 "acid" layer + assets/sound/acid.m4a removed (setLayer now "hum" only). visualHtml.ts rebuilt from the website, whose effects.js no longer imports afx/acid/sleepwalking, so the build.sh stub aliases and noSleepwalking.js are gone (build.sh is back to the plain @ alias).
- **Checked**: list without AFX; long-press sleepless modes reveals Mayday only; Mayday plays (visual + mayday sound). Bundle ids: no afx. iOS export OK.
- **Files modified**: mobile/src/data.ts, mobile/app/index.tsx, mobile/src/audio/engine.ts, mobile/src/visual/visualHtml.ts, mobile/tools/visual/build.sh; deleted mobile/assets/sound/acid.m4a, mobile/tools/visual/noSleepwalking.js

## Iteration — Round 292 (sleepless / wakened)
- **Commit**: 3c4e8d225c27c6ce1c92e80bc433ff757cccaf9e
- **Date**: 2026-12-06T12:39:35Z
- **Changes**: top links "sleepless modes" -> "sleepless", "awakened modes" -> "wakened" (labels + a11y "sleepless: show/hide the options", "wakened: ..."). Arc unchanged (w-280, insets+22).
- **Checked**: 390x844, 375x667, 360x640, 1024x1366, 1366x1024 at sunrise/sunset/noon/midnight: no clash; sun/moon 34-63 px beside the labels at the arc ends and 4-6 px above their line. iOS export OK.
- **Files modified**: mobile/src/components/SideSwitch.tsx

## Iteration — Round 293 (about: peaceful)
- **Commit**: 3c4e8d225c27c6ce1c92e80bc433ff757cccaf9e
- **Date**: 2026-12-06T12:40:17Z
- **Changes**: data.ts ABOUT "quiet, atmospheric" -> "peaceful, atmospheric" (the only copy; screen readers read the same Text).
- **Checked**: about text in preview; iOS export OK.
- **Files modified**: mobile/src/data.ts

## Iteration — Round 295 "App Sundial Match" (mirrors website Rounds 294-295)
- **Commit**: 2e136ab3085b6cbc04ddceb291c98ff2f9a0a006
- **Date**: 2026-12-06T13:33:55Z
- **Web reference**: frontend/src/SkyArc.js (working copy), sunSync.js noonAltitude, App.css .sky-* Round 294/295
- **Changes**: SkyArc rewritten: left/right margins (index arcEnds from SideLinks onEnds = 16 + label text width / 2, min 24) so the arc reaches to above the label middles (labels sit below the arc's line, as the website's "below the arc" rule; NHS link is always below, top+96); rendered after SideLinks so the 34 px sky-time-target wins taps near the ends. Tap: "HH:MM · sunrise in Xh Ym" (sunset by day) + moon phase name at night; 350 ms in, 3.15 s hold, 0.7 s fade; tooltip anchored at x (translate -x*width) so it stays on screen. Night trail: subcurve from left end to the moon (glow path + 1.6 px line), opacity 1 - sun. Dawn colour: arcStroke(warm), warm 0->1 over the 90 min before sunrise, 1->0 over the hour before sunset (minute ticks, no flash); bright skies keep the white stroke. Seasonal height: hf = clamp(0.4 + 0.6 sin(noon altitude)) from noonAltitude(LAT) (location if allowed, else timezone). useSky: dialPlace returns rise/set; noonAltitude added. Kept the app's own 8 min moon<->sun morph.
- **Checked**: 390x844, 360x640, 1024x1366, 1366x1024 at sunrise/noon/sunset/midnight/45 min before dawn: no clash with labels/NHS; arc 56..339 at 390 (was ~140..250); trail at night only; stroke grey 0.13 -> amber 0.33. Seasons at 390 noon: Dec 12/22, Mar 16, Jun 20, Sep 17 px. Taps at both ends show the tip, links untouched; gone after ~4 s. iOS export OK.
- **Files modified**: mobile/src/components/SkyArc.tsx, mobile/src/components/SideSwitch.tsx, mobile/src/hooks/useSky.ts, mobile/app/index.tsx

## Iteration — Round 296 Full Moon Glow
- **Commit**: 0054f58879fd55f67d62b04c2dfdf99205cab4be
- **Date**: 2026-12-06T13:57:13Z
- **Web reference**: frontend/src/SkyArc.js Round 296 (full = clamp((lit - 0.85) / 0.15); opacity 0.7 + 0.25 full; halo 4 + 7 full px, alpha 0.35 + 0.4 full)
- **Changes**: SkyArc: moon face opacity (0.7 + 0.25 full) * (1 - sun); sky-moon-halo View only when full > 0: soft disc (extends 2 + 3 full px, bg alpha 0.04 + 0.06 full) with iOS shadow radius 4 + 7 full, opacity 0.35 + 0.4 full, fading with the moon at sunrise. Phase-driven (minute ticks), no animation.
- **Checked**: midnight stepped over 30 days: halo only on 6 nights around full (0.25 -> 0.64 -> 0.89 -> 1.00 -> 0.95 -> 0.76 -> 0.43), face 0.70 -> 0.95 at full; every other night 0.70 and no halo. iOS export OK.
- **Files modified**: mobile/src/components/SkyArc.tsx

## Iteration — Rounds 298-299 (the sky decides; bigger sun/moon; renames)
- **Commit**: 7d85b570528c475cdaad0326e63550a39f182d0c
- **Date**: 2026-12-07T20:11:58Z
- **Web reference**: frontend working copy: sunSync.js sidesOpen/useSides/useSecretHour, Stage.js (closedSide/peek, arrival, side-close move, alarm, double-tap), ModeList.js faded/secret, Journey.js nextOpen, App.css Round 298, SkyArc.js Round 299
- **Changes**: useSky: sidesOpen (wakened r-1h..s, sleepless not r..s-1h; sundial LAT/LNG), useSides (30 s), useSecretHour (first 30 s of each hour). index: arrival eigengrau if night open else good morning (with that side's options); closedSide + peek (tap the closed link toggles a faded view; reset when the sky changes); side-close effect moves gently (goSide) unless on Milky Way / secret mode; double-tap never crosses onto a closed side; alarm only crosses to morning when open (sidesRef); journey gets sides. useJourney: nextOpen skips closed sides, ends after the last open mode, starts on the first open one. Sides.tsx List: faded (opacity 0.32, no select, a11y "<mode>: opens an hour before …"), faded note, gold secret items (1.5 s ease-in); NightSide showAcid during the secret 30 s (picking unlocks); WakeSide shows secret modes by day. SideSwitch: closed night -> dimmed "sleepless" (a11y "rest in daylight; show them faded"), closed morning -> amber "sunrise" (testID sunrise-button). Round 299: moon 18 px / sun 15 px (size 18 - 3 sun), halo 3 + 4.5 full, shadow 6 + 10 full, hit 38, arc top insets+18; "expand" -> "full screen" (a11y on/off), "countdown" -> "sleep countdown" (label, a11y, sheet title, help, status, legal); cycle a11y "every mode the sky is showing".
- **Checked**: day: arrives on good morning, sleepless dimmed, peek faded list with note, faded tap ignored, double-tap stays; night: amber sunrise, peek faded wakened list, faded tap ignored; dusk: both open. Cycle: night -> sleepless only then fade out; day -> wakened only; dusk -> both. Secret hour: Mayday gold by day (wakened list) and night, gone after 30 s, pickable. Sunset on the morning side -> Eigengrau with the morning fade. Night alarm: rises, stays on sleepless. 390x844, 360x640, 1024x1366, 1366x1024 at sunrise/noon/dusk/sunset/midnight/full moon: body 15-18 px (21-25 iPad), no clash with labels/sunrise/NHS; panel labels single line. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/hooks/useSky.ts, mobile/src/hooks/useJourney.ts, mobile/src/components/{Sides,SideSwitch,SkyArc,Controls,Panels}.tsx

## Iteration — Round 300 (Eigengrau in both lists)
- **Commit**: 7d85b570528c475cdaad0326e63550a39f182d0c
- **Date**: 2026-12-07T20:27:46Z
- **Web reference**: frontend working copy Stage.js (wakeUi, pickEig, side-close skip), ModeList.js (Eigengrau top of MorningList, never faded), Journey.js openAt
- **Changes**: index: arrival always Eigengrau (options side = night if open, else wakened); wakeUi = morningSide || (Eigengrau && sleepless closed) drives here/showNight/showWake/double-tap; side-close move skips Eigengrau; pick(Eigengrau) from any list (even faded) closes peek, opens the open side's list, shows about. Sides: List per-item fading (Eigengrau never faded, testID morning-list-item-eigengrau in the wakened list); WakeSide starts with Eigengrau. useJourney openAt: Eigengrau always open, so cycle starts on it once. Exclusion unchanged.
- **Checked**: day / dusk / night arrival on Eigengrau with the open side's list; faded lists: Eigengrau opacity 1 and works, others 0.32 and inert; cycles: day eigengrau -> wakened, dusk eigengrau -> both, night eigengrau -> sleepless. 390x844, 360x640, 1024x1366, 1366x1024: Eigengrau first, lists clear of options link and top links. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Sides.tsx, mobile/src/hooks/useJourney.ts

## Iteration — Round 301 + Round 303 renames
- **Commit**: 8ead7a52fda12d52293df3c1d0d897378061da11
- **Date**: 2026-12-07T21:02:01Z
- **Web reference**: frontend working copy Stage.js (peekSide, bloom, pickEig), secretChime.js, App.css Round 301
- **Changes**: index: peek -> peekSide (a peeked side that opens stays showing, now live); bloom = time the wakened side opened; secret-hour rising edge -> engine.chime() unless pause / alarm waiting. Sides: Bloom wrapper (opacity from 0.32 -> 1 over 6 s ease) around the wakened list; SideSwitch: "wakened" link blooms 0.45 -> 1. engine.chime(): assets/sound/chime.wav (tools/sound/chime.py renders the website bell: 523/1444/2826 Hz partials, lowpass 1800, gain 0.05, soft echo; -26 dBFS), skipped when muted, paused (hush), alarm waiting (out 0) or not active. Eigengrau from a faded list closes it and opens the open side (already). About text sits left of the wakened list when that is open (beside.right). Renames (labels, a11y, sheet titles, help, options link, legal): "sleep countdown" -> "create a sleep countdown", "pause" -> "pause effects and noise", "cycle" -> "cycle modes".
- **Checked**: faded wakened list open 12 s before it opens: stays, still water 0.32 -> 0.35/0.62/0.93/1.00 over ~6 s, "sunrise" -> "wakened". Chime at :00 -> 1; with pause -> 0. About vs wakened list: no overlap at 390, 1024, 1366. Panel at 390x844, 375x667, 360x640, 1024x1366, 1366x1024: single-line labels, on screen, no overlaps. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/audio/engine.ts, mobile/src/components/{Sides,SideSwitch,Controls,Overlays,Panels}.tsx, mobile/tools/sound/chime.py, mobile/assets/sound/chime.wav

## Iteration — Round 304 (override)
- **Commit**: 5e675dd70e2b7c31f018f1668ffa0b98e810aefa
- **Date**: 2026-12-08T09:12:49Z
- **Web reference**: frontend working copy Stage.js (override, sides memo, secretHour = skyHour || override, setOptsSide(uiSide) on toggle)
- **Changes**: index: override state (session only, not stored); sides = override ? both open : sky sides (useMemo); secretHour = skyHour || override (chime still only on the real hour); toggling keeps the current side's list open (setOptsSide(here)). Options panel: "override" ModeItem (testID override-button, glow) between full screen and alarm; a11y on/off; options link a11y lists it. Turning it off: the existing side-close effect moves gently off a closed side. Cycle already skips Milky Way and Mayday (JOURNEY), so with override it visits both sides.
- **Checked**: night: override -> "wakened" back, list stays, Mayday listed, wakened modes unfaded and pickable; off on Dawn Chorus -> Eigengrau, "sunrise" again. Day: override -> sleepless undimmed, RBD pickable; off -> good morning. Cycle with override at night: eyelid..rbd, morning..madeit (no Milky Way / Mayday). Not kept after reload. Panel (6 items) at 390x844, 375x667, 360x640, 1024x1366, 1366x1024 day + night: on screen, no overlaps. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Controls.tsx

## Iteration — Round 305 (bigger sundial, soft glow, reset to timezone, override glow)
- **Commit**: 73bfe20ca7bd966e1e7986796abfdf35ebbd334f (working copy on top)
- **Date**: 2026-12-08T09:56:22Z
- **Web reference**: frontend working copy App.css Round 305, SkyArc.js (f 0.6 + 0.4 sin, --low, --full), sunSync.js (KEY_TZ, resetToTimezone, askMyLocation, usingLocation), SunPlace.js, Stage.js (data-busy includes override)
- **Changes**: SkyArc: prop top -> base (insets.top + 40, the old bottom); H 30 phone / 36 iPad (top = max(12, base - H)); seasonal factor 0.6..1 (was 0.4..1); Glow (svg RadialGradient): sun core (r c+18), warm horizon halo (r c+24, opacity 1 - min(1, 1.6 y)), moon (r c+14+10 full, brighter with full), all scaled by the sun/moon cross-fade; sun shadow 0.65. useSky: onPlace listeners, usingLocation, TZ_CITY, resetToTimezone (eigengrau-sun-tz=true, forget eigengrau-sun-here, back to tz coords), askMyLocation (clear flag, ask; iOS already-declined -> Linking.openSettings); askLocation skips everything while the tz flag is set; useSides re-checks on place change. Controls: SunPlace line at the foot of the options panel ("sundial: your location" + "reset to timezone" / "sundial: your timezone (City)" + "use my location"); OptionsLink glows for override too (2.5 s each way = 5 s breath), chained sequence instead of Animated.loop (its reset dropped the glow to 0 each round), no jump at start. ui ModeItem pace/glowId; override uses pace 2500, testID override-glow. Moon face already unrendered by day (sun < 1), cross-fade by opacity.
- **Checked**: 390x844 + 1024x1366 at sunrise, sunrise cross-fade, noon, sunset, midnight, June noon, full moon: sun/moon clear of labels, sunrise button, lists (no NHS/about shown at those times on Eigengrau); moon face opacity 0.0007 just after sunrise, 0.30 mid cross-fade, absent at noon. Location: seeded -> "your location"; reset -> "your timezone (UTC)", flag set, place forgotten, still timezone after reload; use my location -> flag cleared. Panel with SunPlace at 390x844, 375x667, 360x640, 1024x1366, 1366x1024 day + night: on screen, no overlaps. Override glow 0.57..1 over 5 s, options halo 0.14..0.55 smooth; reduced motion steady (1 / 0.44). iOS export OK (--no-bytecode: the container is aarch64, hermesc is x86-64).
- **Files modified**: mobile/app/index.tsx, mobile/src/hooks/useSky.ts, mobile/src/components/{SkyArc,Controls,ui}.tsx

## Iteration — Round 306 (override = only the secret modes; replaces Round 304)
- **Commit**: ad09d4c91005f75ec6548eddd6a34536cb63b884 (working copy on top)
- **Date**: 2026-12-08T15:03:21Z
- **Web reference**: frontend working copy Stage.js (override effect, is-override, OverrideScreen onSelect setAcidUnlocked + setIndex), ModeList.js OverrideScreen, App.css Round 306
- **Changes**: index: Round 304 open-everything removed (sides = useSides(), secretHour = sky hour only, no setOptsSide on toggle); override on closes the options panel and about text; every Scaled UI layer (sundial, labels, lists, NHS/status, about, options, mark, kind line) wrapped in Hush (fade 0.8 s, pointerEvents none, accessibilityElementsHidden / no-hide-descendants / aria-hidden); stage tap layer hidden from screen readers too; OverrideScreen in its own Scaled layer; pickSecret = stop cycle, unlock, setIndex (screen stays). New src/components/Override.tsx: Hush + OverrideScreen (fade in 1.2 s; "secret modes" title, Mayday item testID override-item-mayday; backdrop tap closes; bottom "override" testID override-off-button, glow breath 2.5 s each way chained, steady 0.7 with reduced motion; accessibilityViewIsModal). Panel "override" item: no glow, always turns on, website a11y. Sides WakeSide unlocked prop: an unlocked secret mode also lists in the open wakened list (website shows it only in the sleepless list).
- **Checked**: 390x844, 1024x1366, 1366x1024 day + night: on -> everything 0 opacity / aria-hidden, reachable only backdrop (not focusable on iOS: accessible=false), Mayday, override; Mayday picked (playing), screen stays; tap outside -> all back, night list shows Mayday; day: on Mayday no list open, wakened list (opening it) shows Mayday; override button at the bottom closes. Glow 0.2..1 over 5 s; reduced motion steady 0.7. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Override,Sides}.tsx

## Iteration — Round 307 ("alarm" -> "set morning alarm")
- **Commit**: b6532ac63e4f0021c9bf766e3c4bcd6e72fae622 (working copy on top)
- **Date**: 2026-12-08T15:41:54Z
- **Changes**: Controls AwakeCorner: ModeItem label, a11y ("set morning alarm: set for HH:MM. tap to change or clear" / "set morning alarm: no alarm set. tap to set a wake time"), alarm sheet title; OptionsLink a11y list. Status line "alarm 07:00 / alarm off" and the night chip "wake rising at" unchanged. Website not yet renamed at the time (no "set morning alarm" in frontend/src).
- **Checked**: options panel 390x844, 375x667, 360x640, 320x568, 1024x1366, 1366x1024, day + night: one line, inside the panel, no overlaps; sheet title shown. Pre-existing: at 320 wide the alarm sheet's minute "+" is clipped. iOS export OK (--no-bytecode).
- **Files modified**: mobile/src/components/Controls.tsx

## Iteration — Fix: set morning alarm panel at 320 wide
- **Commit**: b6532ac63e4f0021c9bf766e3c4bcd6e72fae622 (working copy on top)
- **Date**: 2026-12-08T15:48:53Z
- **Changes**: ui Sheet: under 360 wide (phones), backdrop side padding 8 and body side padding 16 (was 16/24). Controls AlarmSetter/Stepper slim under 360 wide: row gap 4, stepper gap 2, number 22 px min 30 wide, colon 22 px; buttons stay 44x44. Sheet close button: the absolute corner position moved to a 44x44 wrapper View (it was on Press's inner Animated.View, leaving the Pressable 0 high, so on iOS the x was outside its own bounds and could miss taps); applies to every Sheet.
- **Checked (before/after)**: before at 320x568 the minute + sat at 291-335 past the panel's right edge (304). After at 320x568, 360x640, 375x667, 390x844, 430x932: hour -/+, minute -/+, no alarm and close all inside the panel, 44x44, hit-tested at their centres, taps change the time / clear / close. iOS export OK (--no-bytecode).
- **Files modified**: mobile/src/components/{ui,Controls}.tsx

## Iteration — Round 308 renames
- **Commit**: d87d4b5bc926d6e95ea8b3ef8d99adf4926898cd (working copy on top)
- **Date**: 2026-12-08T16:15:26Z
- **Changes**: "cycle modes" -> "cycle through zones" (label, pace sheet title, screen-reader texts, pace label, options-link list, privacy settings line in Panels.tsx); "set morning alarm" -> "set a gentle wakeup alarm" (label, sheet title, screen-reader texts, options-link list). ui Sheet title: testID {sheet}-title, paddingRight 32 (slim < 360 wide: 15 px, spacing 0.8, paddingRight 40) so it never runs under the close cross (at 320 the new alarm title had ended 1 px from it).
- **Checked**: options panel 320x568, 360x640, 375x667, 390x844, 430x932, 1024x1366, 1366x1024, day + night: both labels one line, inside the panel, no overlaps, panel on screen. Sheet titles one line, 17 px+ clear of the cross on phones. iOS export OK (--no-bytecode).
- **Files modified**: mobile/src/components/{Controls,Panels,ui}.tsx, mobile/app/index.tsx (comment)

## Iteration — Rounds 309 + 310 (secret modes any time, "beats")
- **Commit**: d87d4b5bc926d6e95ea8b3ef8d99adf4926898cd (working copy on top)
- **Date**: 2026-12-08T16:43:49Z
- **Web reference**: frontend working copy ModeList.js (BeatItem, SecretNote removed), Stage.js (wakeUi includes ACID by day, stopBeat on morningSide removed, MorningList showSecret includes acidUnlocked), tripHop.js (4 s to 0.14, then linear to full at 75 s; beat:change)
- **Changes**: engine: beatLevel 0->0.14 over 4 s then linear to 1 at 75 s; onBeat listeners fired on start/stop (stop still fades over 4 s). Sides: useBeatOn + BeatItem ("beats", gold, testIDs night-beat-item / morning-beat-item) after the secret modes in both lists, only when they show and the list isn't faded. Override screen: "beats" under Mayday (override-beat-item). index: wakeUi includes ACID_MODES by day (picking Mayday by day keeps the wakened list open), the stop-beat-on-wakened-side effect removed, the eigengrau-mark long press (app B) works on both sides. No "30 seconds" note existed in the app UI (comments updated). No app equivalent of S (the sleepless heading long press is unreachable, heading hidden).
- **Checked**: 390x844 + 1024x1366: day: no secrets at first; override -> beats on, Mayday -> closing keeps the wakened list with Mayday + beats (was the website bug); still water -> beat still on, Mayday still listed; Mayday from the wakened list keeps the list; beats off. Night: override -> Mayday -> sleepless list shows Mayday + beats; beats on, Insomnia picked, beat stays on. Hourly reveal by day: Mayday + beats shown, Mayday picked, still listed after the 30 s. iOS export OK (--no-bytecode).
- **Files modified**: mobile/src/audio/engine.ts, mobile/src/components/{Sides,Override}.tsx, mobile/app/index.tsx

## Iteration — Round 311: App Secret Gesture (only this item; the second secret mode and the GitHub link wait on the user)
- **Commit**: e4f14a49afdc31917f694704b4b30ce1e76a41b8 (working copy on top)
- **Date**: 2026-12-08T17:32:56Z
- **Changes**: index: secretPeek (session state, website S), secretHour = skyHour || secretPeek for the lists (gold, Mayday + beats in the open list); the hourly bell still follows skyHour only; toggleSecret (selection haptic; off if on, else closes a faded peek, opens the current side's list, shows the secrets); secretPeek cleared when the open list closes. SkyArc: secret/onSecret props; long press (600 ms) on the sun/moon target (tap still shows the time) and on a new sky-arc-press strip over the arc's box (taps there do nothing); screen readers: accessibilityActions "secret" (custom, rotor) + "longpress" on the sun/moon button, labelled reveal/hide the secret modes, plus a hint while they show.
- **Checked**: 390x844 + 1024x1366, day + night: tap sun/moon -> time tip, no secrets; long press body -> Mayday + beats in the open list; again -> hidden; long press on the arc -> shown; closing the list hides them, reopening without; taps at both arc ends leave the lists/links unchanged; reveal then pick Mayday straight away -> playing, still listed. Screen-reader actions not testable in the web preview. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/SkyArc.tsx

## Iteration — Round 313: "activate everything" (replaces Round 306's secret-modes-only override)
- **Commit**: 393d35f22ed313694c9d0365c911d9e879b87fcc (working copy on top)
- **Date**: 2026-12-08T19:10:46Z
- **Web reference**: frontend working copy Stage.js (sides useMemo override, showAcid/secretHour/showSecret include override, setOptsSide on toggle, OverrideScreen removed, testID activate-everything-button, labels), App.css (Round 306 rules removed)
- **Changes**: deleted src/components/Override.tsx (Hush, OverrideScreen); index: sides = override ? both open : sky; secretHour (lists) = skyHour || secretPeek || override (hourly bell still skyHour only); setOptsSide(here) on toggle; Hush wrappers / aria-hidden on the tap layer / pickSecret / panel-closing effect removed; panel item "activate everything" (testID activate-everything-button, glow pace 2500 glowId activate-everything-glow, website a11y), toggles; OptionsLink override glow back (5 s breath). Controls/Sides/ui comments + options-link a11y list renamed. Cycle: useJourney already uses sides and NIGHT excludes Mayday + Milky Way; beats is not a mode.
- **Checked**: label one line inside the panel, no overlaps: 320x568, 360x640, 375x667, 390x844, 1024x1366, 1366x1024, day + night. Night (390, 1024, 320): on -> "wakened" replaces "sunrise", Mayday + beats in the sleepless list, glows on; wakened list opens, Dawn Chorus picked; off -> gentle move to Eigengrau, "sunrise" back, secrets hidden. Night: Mayday picked while on stays listed after off. Day (390, 1024): on -> sleepless not dimmed (0.45 -> 1), list with Mayday + beats, RBD picked; off -> good morning, sleepless dimmed, secrets hidden. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Controls,Sides,ui}.tsx; deleted mobile/src/components/Override.tsx

## Iteration — Round 314: "activate everything" -> "activate secrets"
- **Commit**: 4986542ebacbcce0131350513d763e43a387ed74 (working copy on top)
- **Date**: 2026-12-08T19:38:47Z
- **Changes**: label, screen-reader texts, options-link a11y list, comments; testIDs activate-secrets-button / activate-secrets-glow (were activate-everything-*). Behaviour unchanged. Website not yet renamed at the time.
- **Checked**: one line inside the options panel, no overlaps, panel on screen: 320x568, 360x640, 375x667, 390x844, 430x932, 1024x1366, 1366x1024, day + night; toggling on still glows and shows Mayday. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/{Controls,Sides,ui}.tsx

## Iteration — Round 317: App Time Line (mirrors website Round 316 YourTime)
- **Commit**: ac820453285cedac21c7e01790ab812938da5605 (working copy on top)
- **Date**: 2026-12-08T23:37:49Z
- **Changes**: Overlays: AboutText onSpot (centre of the about words via onLayout); TimeLine ("you own your time", 16 pt, spacing 4.5, white 0.3 / bright rgba(40,30,20,0.32), testID your-time-line, hidden from screen readers): measures itself, places at the spot (x clamped 8 pt from the edges), tries 24 pt lower until clear of every avoid box (8 pt margin) and above the floor, else skips; 2.5 s in, 8 s, 2.5 s out; goes when anything in avoid moves over it. index: avoid = top band (0..insets.top+96: sundial, time label, top links), bottom band (options link, mark), open night/wake list boxes (ScrollView content height, incl. the sunrise / opens-at note), status stack (NHS link, countdown, rising) by onLayout. Starts 600 ms after the about text goes (lists that change with a just-picked mode settle first); not when options closed it (byOptions) or while options is open (optsNow), cleared when options / legal / journey end open.
- **Checked**: first open at 320x568, 375x667, 390x844, 1024x1366, 1366x1024 day + night: shown in full with no clash with lists, notes, status, sundial, links, options or mark, inside the screen; 320 night skipped (no room beside/below the long list). Opacity 0.1 -> 0.9 over ~2.5 s, 1, ~0.86 at 11.5 s, gone by ~13.5 s. Mode pick closing the about text: line every time (4/4; was racing the list growing). Options closing it: no line. Options opened over it: gone, not back. Day: the faded sleepless list opened over it: gone. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Overlays.tsx

## Iteration — Round 320: beats lower bass, slower
- **Commit**: 9d462720b7b902babdb185b62e22b06925089d83 (working copy on top)
- **Date**: 2026-12-09T00:28:24Z
- **Changes**: new tools/sound/beat.py renders the website's tripHop.js synth (same voices/levels/swing/delay/5.2 kHz tone) in headless Chromium OfflineAudioContext, folds the tail onto the start (seamless), loop snapped to whole 1024-sample AAC frames, encodes AAC 48 kb/s 32 kHz mono. Calibration: re-rendering the OLD settings (78 BPM, 39 bars) matched the old file's balance with a constant +2.1 dB, so BEAT_GAIN=1.27 keeps the non-bass parts at the old level. assets/sound/beat.m4a re-rendered: 70.003 BPM (was 78, -10.3%), kick peak gain 0.9 -> 0.54 and bassline 0.45 -> 0.27 (x0.6, -4.4 dB); snare, hats, pad, crackle, delay unchanged; loop 36 bars = 123.424 s (was 39 bars = 120 s). Engine unchanged (rise 0 -> 0.14 by 4 s, full by 75 s; 4 s fade).
- **Measured** (decoded files): <150 Hz -13.27 -> -17.90 dB; 150 Hz-1 kHz -26.65 -> -30.07 (bassline harmonics); 1 kHz+ -38.46 -> -38.56 (unchanged); overall RMS -13.07 -> -17.61, peak -0.42 -> -4.21 dBFS; bar-period tempo 78.0 -> 70.0; seam step 0.0014 (p99 sample step 0.028). Web preview: duration 123.424, level 0.035 @1 s, 0.105 @3 s, 0.152 @5 s; off -> layer gone after 4.5 s. iOS export OK (--no-bytecode).
- **Rebuild**: PLAYWRIGHT_BROWSERS_PATH=/pw-browsers FFMPEG=<imageio-ffmpeg binary> BEAT_GAIN=1.27 python3 tools/sound/beat.py 70 0.6 36
- **Files modified**: mobile/assets/sound/beat.m4a; new mobile/tools/sound/beat.py

## Iteration — Round 321: "acid" in the secret list + the acid rave flash overlay
- **Commit**: 9d462720b7b902babdb185b62e22b06925089d83 (working copy on top)
- **Date**: 2026-12-09T00:38:28Z
- **Web reference**: frontend working copy ModeList.js (AcidItem), Stage.js (startAcid / acid toggle, no rave during a sleep countdown), App.css (.rave-layer / .rave-flash, reduced motion 3 s + 4.5 s)
- **Changes**: new src/components/Rave.tsx RaveLayer (port of .rave-layer/.rave-flash: 18 x 20 degree svg wedges magenta/green/cyan/yellow from 12 o'clock + white radial 0.4 -> 0 at 60%, mixBlendMode screen; flash opacity 0.9 / 0.08 halves of 0.8 s (reduced 3 s); 9 colour steps = CSS hue-rotate matrix k x 40 deg over 3.6 s (reduced 4.5 s); holds 6.8 s then eases out 1.2 s; re-renders only on flash/step changes; hidden from screen readers). The app only had the WebView canvas hue rave before (visual "rave" message), which still runs. Sides: AcidItem ("acid", gold, night-acid-item / morning-acid-item) after beats wherever the secret list shows. index: acid = { on: raving, toggle } (stop if running; no start while the Milky Way countdown runs; unlocks Mayday like the website; raveN key restarts the overlay); RaveLayer above the visual and moon veil, under the UI; existing 8 s auto-end.
- **Checked**: activate secrets at 390x844 night/day, 1024x1366 day, 1366x1024 night: acid item shown, rave starts; measured over 6 s: 1.33 bright flash onsets/s (8 in 6 s; 1.25 long-run), 2.34-2.5 colour steps/s, at most 2 flashes in any 1 s; reduced motion 0.33 flashes/s, 1.84 steps/s (2 long-run), max 1 in any 1 s. Ends by itself (gone by 8.7 s), restarts, stops on a second tap, label "acid is on: tap to stop the acid rave". Long press on the sundial (390 night, 1024 day) and the hourly reveal (390 day, 1366 night) show the acid item. During a sleep countdown the item shows but the rave does not start. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Sides.tsx; new mobile/src/components/Rave.tsx

## Iteration — Round 322: beats re-made with the website's AFX / braindance rumble
- **Commit**: 9d462720b7b902babdb185b62e22b06925089d83 (working copy on top)
- **Date**: 2026-12-09T00:42:33Z
- **Web reference**: frontend working copy tripHop.js (rumble(): gain 0.06, saw + square -8..-14 cents at root/2, 120 Hz LP Q 1.5 wobbling 55 Hz at 0.9-1.8 Hz, 0.23 Hz 12-cent drift, 0.4 s rise / 0.5 s fade, 28% 1/32 stutters to 0.15-0.4 on sixteenths 1-15; on the music bus once a bar)
- **Changes**: tools/sound/beat.py: the rumble voice copied from the website, RUMBLE env (default 0.06, 0 = without), ONLY=rumble|bass solo renders for measuring (never encoded); assets/sound/beat.m4a re-rendered (70.003 BPM, LOW 0.6, 36 bars, BEAT_GAIN 1.27, 3949568 samples = 123.424 s, unchanged length). Engine unchanged (rise 0.14 by 4 s, full by 75 s; 4 s fade).
- **Measured**: solo renders: rumble RMS -31.0 dB, bassline -18.3 dB -> rumble 12.7 dB under the bassline; 82% of the rumble's energy under 60 Hz, 98% under 150 Hz. Whole loop vs Round 320: <60 Hz -23.64 -> -23.24 dB (+0.4, the rumble), 60-150 Hz -19.24 -> -19.27, 150 Hz-1 kHz -30.07 -> -29.99, 1 kHz+ -38.56 -> -38.43, RMS -17.61 -> -17.52, peak -4.21 -> -4.10 dBFS. Seam: last->first sample step 0.005 (p99 0.028); looped twice, the join's 2nd difference 0.023 vs p99.9 0.045 elsewhere (no click). iOS export OK (--no-bytecode).
- **Rebuild**: PLAYWRIGHT_BROWSERS_PATH=/pw-browsers FFMPEG=<imageio-ffmpeg binary> BEAT_GAIN=1.27 python3 tools/sound/beat.py 70 0.6 36
- **Files modified**: mobile/tools/sound/beat.py, mobile/assets/sound/beat.m4a

## Iteration — Round 323: the top-right link reads "sunrise" at all times
- **Commit**: 3398800bf595d070298f1f2dc02f8895733d191c (working copy on top)
- **Date**: 2026-12-09T01:00:04Z
- **Changes**: SideSwitch: the open morning link's label/name "wakened" -> "sunrise" (screen reader "sunrise: show/hide the options"); the closed (night) one keeps its amber look, its screen-reader text now "sunrise: the sunrise modes open an hour before sunrise; show them faded / hide them". testIDs unchanged (side-link-morning when open, sunrise-button when closed). The faded-list note was already "opens an hour before sunrise"; no other visible "wakened" left (comments only). Website not yet changed at the time.
- **Checked**: 320x568, 390x844, 1024x1366, 1366x1024 at day, sunrise, night and night + activate secrets: always "sunrise"; amber rgba(253,214,150,0.92) only at night when closed, white 0.92 otherwise; inside the screen; the arc ends exactly over the label's middle; sun/moon never touch either label. iOS export OK (--no-bytecode).
- **Files modified**: mobile/src/components/SideSwitch.tsx

## Iteration — Round 324: braindance secret mode, acid squelch, alarm birdsong, readable gold pills
- **Commit**: 265e5ef449cf1a6d4d2f9fd24a0c8a471b59f598 (working copy on top)
- **Date**: 2026-12-09T01:32:53Z
- **Web reference**: frontend working copy braindance.js, acidSquelch.js, morningSounds.js (useAlarmBirds, chorus key), effects.js (braindance in EFFECTS / ACID_MODES), Stage.js (useBraindance / useAcidSquelch / useAlarmBirds conditions), App.css (.ml-secret[data-active] ink)
- **Changes**:
  - Visuals: rebuilt the WebView bundle (tools/visual: /tmp/bundler esbuild, ./build.sh visual.js visual.bundle.js && node gen.js); only change vs the old bundle = braindance. New tools/visual/tripHopShim.js aliased for @/tripHop (build.sh): beatSteps() from window.__beatClock {pos, at}, step = the recording's sixteenth (36 bars / 3949568 samples); visual.js handles {t:"beat", on, pos}.
  - data: braindance in EFFECTS and ACID_MODES (so every secret list shows it; useJourney skips it). index: soundFor(braindance) = silence; brain = id braindance && unlocked -> startBeat if off (stop on leaving only if it started it); sends the beat position every 2 s.
  - Sound: new tools/sound/secret.py (OfflineAudioContext from the website code): acid_0..3.m4a (4 random patterns, 8 s + 0.1 s release, -31 dB RMS) and alarmbirds.m4a (BUILD.chorus timing run in render time: first call 6.1 s, +1 voice every 9 s to 10; 120 s; x1.42 to match chorus.m4a at its full end). engine: startSquelch/stopSquelch (0.3 s fade; auto-off at 9 s), startAlarmBirds(rise) (0 -> 0.5 over max(5, rise) s, scaled by out like the website; chorus.m4a loop takes over at 118 s), stopAlarmBirds (~12 s fade), beatPos(). index: squelch while raving && !wait; alarm birds while awake.on && !wait && id !== chorus.
  - ui ModeItem secret prop: active gold secret items keep the dark pill ink (rgb(18,15,42)); used for gold list items, beats, acid.
- **Checked**: 390x844 night: braindance -> beat on, clock in the WebView, 4.52 re-arrangements/s (sixteenths 4.67/s), brightness swings 1.0/s, mean luminance range 1.1% of full scale; reduced motion 1.51 re-arrangements/s, 0.84 swings/s, 0.7%; leaving stops the beat; beat started by "beats" stays. Acid: acid_k plays with the rave, gone by 9.5 s, stops with a tap, none while paused (the rave still runs, as on the website). Alarm at 07:00: alarmbirds layer appears with the rise, 0.005 -> 0.009 in 5 s (10 min rise). 320x568, 390x844, 1024x1366, 1366x1024: Mayday, braindance, beats, acid all on screen; active pill ink dark. iOS export OK (--no-bytecode).
- **Files modified**: mobile/app/index.tsx, mobile/src/{data.ts,audio/engine.ts,components/ui.tsx,components/Sides.tsx,visual/visualHtml.ts}, mobile/tools/visual/{visual.js,build.sh}; new mobile/tools/visual/tripHopShim.js, mobile/tools/sound/secret.py, mobile/assets/sound/{acid_0..3,alarmbirds}.m4a

## Iteration — Round 325: "secrets" option last, secret row above options, 5-minute auto-off, Mayday removed
- **Commit**: 123de4b200f91cb1928899102bf90d54fbfa79c8 (working copy on top)
- **Date**: 2026-12-09T02:38:29Z
- **Web reference**: frontend working copy ModeList.js (SecretRow), Stage.js (secretsShown, 5-minute timer on override/secretPeek, "secrets" button last), effects.js (ACID_MODES = ["braindance"], mayday removed), App.css (.secret-row)
- **Changes**:
  - data: Mayday gone (EFFECTS, ACID_MODES = ["braindance"]); engine: mayday sound removed; assets/sound/mayday.m4a deleted; tools/visual/harness.js useMayday removed; visualHtml.ts rebuilt from the website (only change: no mayday mode).
  - Sides: lists never show secret modes (no gold items, beats or acid in them); new SecretRow (braindance, footer-beat-item, footer-acid-item; testID secret-row, secret-row-braindance) eases in over 1.2 s, fades out over 1.2 s when leaving.
  - index: secretsShown = hourly reveal || long press || secrets; row sits at bottom+94 (just above options), hidden while options is open; lists end at bottom+134 while it shows (98 otherwise). 5 min (x globalThis.__secretScale) after secrets/long press: row fades, then secrets and the long press switch off. Long press while secrets is on restarts the 5 minutes; otherwise toggles. Toggling secrets keeps the side's list open (now in its onPress, so the auto-off doesn't open a list).
  - Options: "activate secrets" -> "secrets", last after the alarm, sundial line below; options link screen-reader text updated. Panel now scrolls within the space above the options link (sideways phones: it ran off the top before).
  - SkyArc screen-reader action: "keep the secret modes for 5 more minutes" while secrets is on.
- **Checked**: 320x568, 390x844, 844x390, 568x320, 1024x1366, 1366x1024, night (01:20) and day (13:20): no secret items in any list; options order ends awake, secrets, sun place; row on screen, not overlapping options, eigengrau mark, lists, NHS link or statuses, with cycle through zones running too; picked braindance not in lists, its pill ink rgb(18,15,42). Timing at 1/100 scale: long press renews, row fades then gone, braindance beat still playing, secrets glow off, sunrise side faded again at night. Long press without secrets: shows then hides. Hourly reveal (01:59:52, 13:59:52) shows the row for 30 s. iOS export OK (--no-bytecode). The app has no cycle timer (website-only), so nothing to avoid there.
- **Files modified**: mobile/app/index.tsx, mobile/src/{data.ts,audio/engine.ts,components/Sides.tsx,components/Controls.tsx,components/SkyArc.tsx,visual/visualHtml.ts}, mobile/tools/visual/harness.js; deleted mobile/assets/sound/mayday.m4a

## Iteration — Round 326: faded modes can be picked and played
- **Commit**: d81df7f8fa93757f0e08011ad14c95ab5997ed4f (working copy on top)
- **Date**: 2026-12-12T12:00:35Z
- **Web reference**: frontend working copy ModeList.js (Item always onSelect, no aria-disabled), App.css (faded 0.32, active faded 0.7), Stage.js (side-closed move effect deps [sides.night, sides.morning])
- **Changes**: Sides List: faded items press onSelect, keep 0.32 look (0.7 when playing), active pill shown, no disabled state; screen-reader label "<name>[, playing]: opens an hour before …" as a button. index: the gentle move off a closed side only runs when sides.night/sides.morning change (real sunrise/sunset or secrets switching off).
- **Checked**: 320x568, 390x844, 1024x1366, 1366x1024, night (pick still water from the faded sunrise list) and day (pick Insomnia from the faded sleepless list): after 20 s still playing (visual mode unchanged), wrapper 0.7 vs others 0.32, note shown, role button, no aria-disabled. Real sunrise (07:57 London) with Insomnia playing from the open list: moved to good morning when the sleepless side closed. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/components/Sides.tsx

## Iteration — Round 327: braindance colour burst, secrets row dims over 5 minutes
- **Commit**: e221405642e68d446e46d23877657cc2b989d3d8 (working copy on top)
- **Date**: 2026-12-12T12:49:57Z
- **Web reference**: frontend working copy braindance.js (beatBurst, safeHue, shards), tripHop.js (beatBurst), ModeList.js/Stage.js/App.css (SecretRow dimSecs, revealAt key)
- **Changes**: engine.beatAge(); braindance beat sync message carries age; tools/visual/visual.js stores it in __beatClock; tripHopShim.js beatBurst (75 s full + 20 s ramp, __beatScale for tests); visualHtml.ts rebuilt (website braindance burst). SecretRow dimSecs: linear 1 -> 0.45 over 300 s (x __secretScale) multiplied with the fade; keyed by revealAt (secrets / long press / long press while on); hourly reveal not dimmed.
- **Checked**: 1280x720 (website size) normal lum 0.0397 -> 0.0868, reduced 0.0401 -> 0.0481, 0 whole flashes, worst tile 0.25/s, max frame jump 0.008 (at 5x speed). 390x844 normal 0.068 -> 0.125, tile 0.17/s, jump 0.013; 1024x1366 0.043 -> 0.104, tile 0.25/s. Row dim at 1/10 scale: 0.96, 0.81, 0.63, 0.48 at 2/10/20/28 s; long press back to 0.96; hourly stays 1. iOS export OK.
- **Files modified**: mobile/app/index.tsx, mobile/src/audio/engine.ts, mobile/src/components/Sides.tsx, mobile/src/visual/visualHtml.ts, mobile/tools/visual/{visual.js,tripHopShim.js}

## Iteration — Round 329: store readiness (App Store + Google Play)
- **Commit**: d30e614673c86f4665af87ff9e0992a523d4f89f (working copy on top)
- **Date**: 2026-12-16T09:43:51Z
- **Changes**:
  - app.json: android.package com.emergent.closedeyesvisuals.fuhvjy -> life.eigengrau.app (matches iOS); ios.buildNumber "1", android.versionCode 1 (version 1.0.0).
  - Location: expo-location plugin configured (it was auto-applied with generic "Allow $(PRODUCT_NAME)..." strings, a motion string and a precise-location string): one honest optional message for WhenInUse/Always keys, motionUsagePermission false (pod motion code off), full-accuracy off, no background location, no location foreground service. infoPlist NSLocationWhenInUseUsageDescription moved into the plugin.
  - Android permissions: explicit list now coarse + fine location (expo-audio adds FOREGROUND_SERVICE + FOREGROUND_SERVICE_MEDIA_PLAYBACK + MODIFY_AUDIO_SETTINGS); WAKE_LOCK dropped (unused); blockedPermissions RECORD_AUDIO, ACCESS_BACKGROUND_LOCATION, FOREGROUND_SERVICE_LOCATION, SYSTEM_ALERT_WINDOW, READ/WRITE_EXTERNAL_STORAGE, USE_BIOMETRIC, USE_FINGERPRINT.
  - New plugins/withoutLocationServices.js removes expo-location's two foregroundServiceType="location" services from the Android manifest.
  - ios.privacyManifests: no tracking, no collected data; UserDefaults CA92.1, FileTimestamp 0A2A.1/3B52.1/C617.1, SystemBootTime 35F9.1, DiskSpace E174.1/85F4.1 (prebuild had produced no PrivacyInfo.xcprivacy before).
  - engine.ts keepAlive(): Android only, the mode loop player setActiveForLockScreen(true, {title: eigengrau, artist: eigengrau.life}) so expo-audio's mediaPlayback foreground service (media notification) keeps sound going with the screen off.
  - yarn add expo-asset@~58.0.18 (expo-doctor: missing peer of expo-audio).
- **Checked**: npx expo config introspect; prebuild (temp copy /tmp/pb) Android manifest + build.gradle (applicationId/namespace life.eigengrau.app, versionCode 1) and iOS Info.plist/PrivacyInfo.xcprivacy/Podfile.properties (motion off); expo-doctor 19/20 (only SDK patch/minor version drift left); iOS export OK; web preview loads.
- **Files modified**: mobile/app.json, mobile/package.json, mobile/src/audio/engine.ts, mobile/plugins/withoutLocationServices.js (new)

## Iteration — Round 330: shorter about text; store builds load paintings from eigengrau.life
- **Commit**: d30e614673c86f4665af87ff9e0992a523d4f89f (working copy on top)
- **Date**: 2026-12-16T09:47:21Z
- **Changes**: data.ts ABOUT = "Eigengrau is a peaceful, atmospheric experience for those who cannot sleep." (the "dreamlike interactive space" sentence gone; screen readers read the same Text). api.ts: LIVE_SITE https://eigengrau.life; SITE = live when EXPO_PUBLIC_BACKEND_URL is missing, or is a preview address (preview.emergentagent.com / emergent.host / emergent.sh) in a release build (!__DEV__); otherwise the env value (preview/dev unchanged).
- **Run-time files from the site**: only /eyelid/rel1.jpg ... /eyelid/rel50.jpg (Eyelid Hallucinations, via the visuals WebView/iframe <base href=SITE>). Everything else (sounds, fonts, icons, visuals code) is bundled. All 50 return 200 image/jpeg from eigengrau.life.
- **Checked**: iOS export (release) bundle contains SITE logic resolving to https://eigengrau.life; web preview iframe base is still the preview address; about text shows the one sentence with Mind + legal & privacy below.
- **Files modified**: mobile/src/api.ts, mobile/src/data.ts

## Iteration — Round 331: faint line reads "look away"
- **Commit**: dab1b8a26ed0baa68ffb8fc8be18686093b88949 (working copy on top)
- **Date**: 2026-12-16T09:49:08Z
- **Changes**: Overlays.tsx YourTime text "you own your time" -> "look away" (testID your-time-line unchanged; the line is hidden from screen readers as before, so there is no spoken text to change); comments in Overlays.tsx / index.tsx updated. Timing (2.5 s in, 8 s, 2.5 s out) and placement unchanged.
- **Checked**: web preview first open: "look away" fades in where the about words were (left of the open list); iOS export OK.
- **Files modified**: mobile/src/components/Overlays.tsx, mobile/app/index.tsx (comments)

## Iteration — Round 332: about text on two lines
- **Commit**: b8537b38eb79651682f796beada522de5e6a6a99 (working copy on top)
- **Date**: 2026-12-16T14:43:04Z
- **Changes**: data.ts ABOUT_LINES ["Eigengrau is a peaceful,", "atmospheric experience for those who cannot sleep."]; Overlays.tsx AboutText renders them joined with a line break, accessibilityLabel = ABOUT (one sentence), testID about-words. Mirrors website About.js (sr-only sentence + two aria-hidden lines).
- **Checked**: iPad 1024x1366 / 1366x1024 and 430x932: exactly the two lines. 390x844 (4 lines), 375x667 and 320x568 (5 lines): the text sits in the narrow column beside the open list, so each line also wraps, the break after the comma kept; no overlap with the list, options or statuses. aria-label is the full sentence. iOS export OK.
- **Files modified**: mobile/src/data.ts, mobile/src/components/Overlays.tsx

## Iteration — Rounds 333-335: story book, distraction mode, noise mixer, 30-minute sleep fade
- **Commit**: 7c9d57aa2c494bb6c73ce13d3016a1a97575ca23 (working copy on top)
- **Date**: 2026-12-17T08:08:28Z
- **Web reference**: StoryBook.js, audio.js (setVolume v^2), distraction.js, distractionSounds.js, DistractionMix.js, ModeList.js (NHS link), effects.js order, Stage.js
- **Changes**:
  - Story book (src/components/Distraction.tsx StoryBook) in options between the alarm and secrets: Sheet "story book" / "listen to a story", Audible + Nosy Crow links (Linking.openURL), Eigengrau volume slider (engine.setVolume, session only, heard as v^2 on every layer, drips and chime; engine.alarmFull = awake.on keeps the rising alarm at full), close button.
  - Distraction mode (data.ts after RBD, NHS "how to get to sleep"); visualHtml.ts rebuilt (website distraction.js). Sounds: tools/sound/distraction.py renders d_rain/d_cafe/d_traffic/d_fan.m4a (90 s seamless loops, website recipe, at 2x LEVELS); engine startDistraction/stopDistraction: 4 noise layers, drift 0.35-1 every 20-40 s, mix 0-100 (x2 = %), fade (1-p)^2 over 30 min (__distractionFadeScale), volume x min(out, fd); at silence players pause; restartFade on re-pick / fade on. soundFor(distraction) = null (silent keep-alive loop).
  - Under a sleep countdown started from distraction the noises carry on (index.tsx carry ref).
  - Mix (DistractionMix) under the NHS link (NhsLink now also under a faded list, since faded modes play): 4 sliders with "off" at 0, fade switch with status text, close.
  - Options panel maxHeight now keeps it below the sundial/side links (at 320x568 its first row used to sit under them and taps missed).
- **Checked**: night list order ends RBD, distraction; mixer values, cafe 0 -> off/volume 0, traffic 200%; fade at 1/250 scale: softens, "faded to silence", players paused, switch off -> playing, on -> restart; re-pick restart; story volume 28% -> layers x0.078, alarmFull -> full; countdown from distraction keeps noises; layouts 320x568/390x844/1024x1366/1366x1024 night+day all panels on screen; sleep panel controls inside the screen (reachable by scrolling the list at 320); distraction visual lum 0.061, max frame jump 0.0009, 0 flashes. iOS export OK.
- **Files**: mobile/app/index.tsx, mobile/src/{data.ts,audio/engine.ts,components/Distraction.tsx (new),components/Sides.tsx,visual/visualHtml.ts}, mobile/tools/sound/distraction.py (new), mobile/assets/sound/d_*.m4a (new)

## Iteration — Round 336 (app part): privacy policy and support links
- **Commit**: d6ff15b63737054836199eb2c69929a0086a30e5 (working copy on top)
- **Date**: 2026-12-17T08:33:04Z
- **Changes**: data.ts PRIVACY_URL / SUPPORT_URL (eigengrau.life/privacy.html, /support.html, both 200). Panels.tsx PolicyLinks (standalone link elements, role link, labels "privacy policy, on eigengrau.life" / "support and help, on eigengrau.life", hint "opens in your browser"), at the top of legal & privacy; also in the options panel under the sundial line with a "legal & privacy" link (testIDs options-legal-link, options-/legal-privacy-page-link, options-/legal-support-page-link), so they are reachable at any time (the about-text legal link only shows on first open). ui.tsx LinkText gains accessibilityRole link + optional a11y label. Legal text: settings bullet now also names the local visit count (charity rotation) and "never sent to us or anyone else"; Content mentions the story book links.
- **Checked**: text vs code: no analytics/tracking/network calls besides /eyelid paintings (from eigengrau.life in store builds); stored keys are settings, location (only if allowed), about-shown, charity visit count, all on the phone. Links on screen and tappable at 320x568, 390x844, 1024x1366, 1366x1024. iOS export OK.
- **Files**: mobile/src/{data.ts,components/Panels.tsx,components/ui.tsx}, mobile/app/index.tsx

## Iteration — Round 343 (app catch-up of website Rounds 338-341)
- **Commit**: 94e4beb5a0a1b873ff67c1a745af9836321434d7 (working copy on top)
- **Date**: 2026-12-18T00:39:43Z
- **Changes**:
  - Swarming beat: tools/sound/beat.py + the website's swarm voice (4 voices, SWARM 0.05, lp 150 Hz, off-beat sixteenths; pans left out since the loop is mono); beat.m4a re-rendered with BEAT_GAIN=1.27 python3 tools/sound/beat.py 70 0.6 36. Solo levels: swarm rms -45.1 dBFS (peak -28.5), rumble -31.2, bass -18.3; full loop peak -3.6, rms -17.5, 123.4 s.
  - Calendar: src/components/SunCalendar.tsx ("add sunset & sunrise to calendar" in options after the alarm, before story book): next sunset + following sunrise from useSky nextSunPair (sundial place), .ics (website format) written to cache and shared with expo-sharing (UTI com.apple.ical.ics), web download; Google Calendar links; "no sign-in; nothing is sent to us".
  - Footer: Controls.tsx Footer (charity line left, one line with ellipsis, full text for screen readers; "legal & privacy" right), at bottom+12 beside the mark; AboutLinks removed from under the about text; the Round 336 options line (legal + privacy + support) removed (privacy/support stay at the top of legal & privacy).
  - About text: "Eigengrau is a peaceful" / "atmospheric experience for those who cannot sleep" (no comma, no full stop); screen readers get the one sentence.
  - Options link label lists the calendar and story book; legal text mentions the calendar file is made on the phone.
- **Checked**: 320x568, 375x667, 390x844, 430x932, 1024x1366, 1366x1024 night+day: footer on screen, no overlap with mark, options, secrets row, lists, NHS, statuses; calendar panel times (Fri 3:53 PM / Sat 8:03 AM London) and .ics download valid; legal panel opens from the footer. iOS export OK.
- **Files**: mobile/app/index.tsx, mobile/src/{data.ts,hooks/useSky.ts,components/Controls.tsx,components/Panels.tsx,components/SunCalendar.tsx (new)}, mobile/tools/sound/beat.py, mobile/assets/sound/beat.m4a

## Iteration — Round 344 (app part): about text "… peaceful" / "and atmospheric …"
- **Commit**: f2ad271ba8c6e802d8265608e571a611a2a95cf7 (working copy on top)
- **Date**: 2026-12-18T00:44:17Z
- **Changes**: data.ts ABOUT "Eigengrau is a peaceful and atmospheric experience for those who cannot sleep" (screen-reader label), ABOUT_LINES ["Eigengrau is a peaceful", "and atmospheric experience for those who cannot sleep"]. Overlays.tsx aboutTextBeside 17/27 (was 19/30) so line 2 stays one line beside the list on iPad (phones keep the 15/23 small style).
- **Checked**: 320x568 (5 lines in the narrow column beside the list, inside, no overlap), 390, 430, 768x1024, 1024x1366 and 1366x1024 (exactly 2 lines). iOS export OK.
- **Files**: mobile/src/data.ts, mobile/src/components/Overlays.tsx

## Iteration — "Distraction" capitalised; compact options panel (website Round 345)
- **Commit**: ddf565897476fab06c4cf598ba9f25cdf19f7bb4 (working copy on top)
- **Date**: 2026-12-18T01:03:17Z
- **Changes**: data.ts mode name "Distraction" (list, cycle, nameOf everywhere); Distraction.tsx mix sheet title "Distraction mix" and the mix button's screen-reader label. index.tsx panelBig x0.75 (iPad 24 -> 18, phones 22 -> 16, 320 wide 17 -> 13). Controls.tsx optInner gap 10 -> 6, optPanel padding 16/22 -> 12/16, awakeTimer sub-lines 11 -> 10 (padding 6 -> 5). Option rows keep their 32 pt minimum height.
- **Checked**: 320x568 (panel scrolls a little, as before; all rows 32 pt), 390x844 (no scroll, 454 tall, was 560), 1024x1366 / 1366x1024 (647 tall). iOS export OK.
- **Files**: mobile/src/data.ts, mobile/src/components/Distraction.tsx, mobile/src/components/Controls.tsx, mobile/app/index.tsx

## Iteration — Rounds 342/347/348 (app): moon events, waves + fire, full-moon glow, comma back
- **Commit**: f102825eb1103d5640077182fd51bd3766a778cf (working copy on top)
- **Date**: 2026-12-18T01:27:11Z
- **Changes**:
  - useSky nextMoonEvents (website moon.js); SunCalendar: calendarEvents (sun first, then full/new moon by time), "add all N" .ics (eigengrau-sun-and-moon.ics; moon events without LOCATION), Google link per event, moon times with date; sheet title "sun & moon".
  - tools/sound/distraction.py: waves + fire (website generators; ONLY=waves,fire), d_waves.m4a (rms -27.1) / d_fire.m4a (-30.5) vs rain -28.1, cafe -29.9; engine NOISES + mix/drift for waves, fire (in the 30-min fade); mix panel labels.
  - FullMoon.tsx FullMoonGlow (svg radial silver from the top, 8 s fade in, 24 s breathe 1-0.7, reduced motion single fade, "full moon tonight" at top+76) shown when moon.name === "full moon" (lit > 0.97) and here === "night".
  - About: "Eigengrau is a peaceful," / "and atmospheric experience for those who cannot sleep"; label with the comma.
- **Checked**: 320x568, 390x844, 1024x1366 full-moon night (24 Dec 2026): glow 0.45 at 4 s, 0.985 at 10 s, breathing 0.70-0.93, note clear of links/lists/sundial; day/sunrise side and non-full night: none; reduced motion steady 1. Calendar 4 events + valid .ics. 6 noises at 0.348 each; waves/fire sliders; "OFF" at 0. About 2 lines on iPad. iOS export OK.
- **Note**: in the web preview the paintings are blocked (preview dev server sends Cross-Origin-Resource-Policy: same-origin since a recent website change); eigengrau.life sends none and native WebView loads them same-origin.
- **Files**: mobile/app/index.tsx, mobile/src/{data.ts,hooks/useSky.ts,audio/engine.ts,components/SunCalendar.tsx,components/Distraction.tsx,components/FullMoon.tsx (new)}, mobile/tools/sound/distraction.py, mobile/assets/sound/d_waves.m4a, d_fire.m4a (new)

## Iteration — Round 349 (app): full stop back, options panel 20% smaller, options beside the mark
- **Commit**: f102825eb1103d5640077182fd51bd3766a778cf (working copy on top)
- **Date**: 2026-12-18T01:33:48Z
- **Changes**: data.ts about line 2 ends "sleep."; index.tsx panelBig = max(11, round(0.6 x base)) (iPad 14, 390 13, 375 12, 320 11), options panel now sits at bottom+58; mark + OptionsLink in one centred row at bottom+10 (testID eigengrau-line; narrow: mark 11/2.6 pad 6, options 9/1.8 pad 6, both 40 tall); secrets row moved to bottom+54 and lists always end at bottom+98; Footer charity width = (ui.w - pair width)/2 - 16 (onLayout), "legal &\nprivacy" stacked under 400 wide. Controls.tsx optInner gap 4, optPanel padding 10/14, awakeTimer 9.
- **Checked**: 320x568, 375x667, 390x844, 430x932, 1024x1366, 1366x1024, night + day, with and without the secrets row: no overlaps between mark, options, charity, legal, secrets row, lists, NHS, statuses; all on screen; option rows 32 pt (45 on iPad); panel scrolls only at 320x568. iOS export OK.
- **Files**: mobile/app/index.tsx, mobile/src/components/Controls.tsx, mobile/src/data.ts

## Iteration — "legal & privacy" renamed "notices"
- **Commit**: 566da2e474a2f4751d91b3595800f316b23df6ca (working copy on top)
- **Date**: 2026-12-18T01:38:26Z
- **Changes**: Controls.tsx Footer link text "notices" (one line at all sizes; the two-line stack and its prop are gone), screen-reader label "notices, with the privacy policy and support"; Panels.tsx sheet title "notices" (privacy policy / support links unchanged); comments in index.tsx / Panels.tsx. testIDs unchanged (legal-link, legal-panel).
- **Checked**: 320x568, 390x844, 1024x1366, 1366x1024 (with and without the secrets row): "notices" on one line, no overlaps, on screen; the panel opens titled "notices". iOS export OK.
- **Files**: mobile/src/components/Controls.tsx, mobile/src/components/Panels.tsx, mobile/app/index.tsx

## Iteration — Round 351 (app): "options" in the bottom-right corner beside "notices"
- **Commit**: 566da2e474a2f4751d91b3595800f316b23df6ca (working copy on top)
- **Date**: 2026-12-18T01:45:32Z
- **Changes**: index.tsx mark centred alone again (onLayout width -> markW; charity width (ui.w - markW)/2 - 16); OptionsLink passed into Footer's new options slot, rendered in the right-corner row before "notices" (testID corner-links); under 360 wide both corner links are tighter (padding 4, options letter-spacing 1.2). Controls.tsx optWrap now right-aligned (left/right 10, flex-end) so the panel opens above the corner.
- **Checked**: 320x568, 375x667, 390x844, 1024x1366, 1366x1024: mark centred (0 offset), no overlaps between mark, options, notices, charity, secrets row, lists; panel fully on screen above the corner (scrolls only at 320x568). iOS export OK.
- **Files**: mobile/app/index.tsx, mobile/src/components/Controls.tsx

## Iteration — Round 352 (app): the charity line fades in and out
- **Commit**: 80c925eb557dd429dd80f4b4b4e53015a80dbe3e (working copy on top)
- **Date**: 2026-12-18T02:07:23Z
- **Changes**: Controls.tsx useCharityCycle (website CharityFooter): line starts hidden (opacity 0); 3 s after the about text is gone it fades in 6 s, stays 20 s, fades out 6 s, rests 40 s, then returns with the next of the four charities (starting from the per-visit pick). Reduced motion: 1.5 s fades. While hidden pointerEvents none and the link has no onPress; never aria-hidden, so screen readers always read it. globalThis.__charityScale speeds the timings for checks. index.tsx passes aboutOn={aboutN > 0} to Footer.
- **Checked**: 390x844, 320x568 (scale 0.1): hidden while the about text shows, in after the delay, out, next charity on return, link taps auto only while shown; 1024x1366 reduced motion (scale 0.4): 0.6 s fade = 1.5 s, delay 1.2 s = 3 s. Line clear of the centred mark. iOS export OK.
- **Files**: mobile/src/components/Controls.tsx, mobile/app/index.tsx

## Iteration — Round 353 (app): Distraction scenes and the full-moon shimmer
- **Commit**: abcf1540a4638fd24baa1099f1efd8c4d45154d6 (working copy on top; website Round 353 is uncommitted in frontend/src/distraction.js, fullMoonShimmer.js, Stage.js)
- **Date**: 2026-12-18T02:19:51Z
- **Changes**:
  - Visuals: tools/visual/visual.js imports the website's distractionSounds store and takes a new "mix" message; visualHtml.ts rebuilt (build.sh + gen.js) so the website's own distraction.js shore/fire scenes run in the app. index.tsx sends engine.mix to the visuals on mount and on every Distraction change (engine.onDistraction).
  - Sound: tools/sound/shimmer.py (new) renders the website's fullMoonShimmer.js (5 sines on A, ±6 cent detune, pan as mono mix, HP 1200 Q1, 5.5 Hz tremolo 0.75±0.25, self-timed swells; whole cycles + repeating schedule = seamless 120 s) at the site's level (peak 0.0065, rms -59.4 dB) -> assets/sound/shimmer.m4a. engine.ts SOUNDS.shimmer + setShimmer/shimmerOn (fade in 10 s linear, out ~3 s, under "out"/pause/volume). index.tsx: shimmer = full moon && here === "night" && not a morning mode && not paralysis/hypnagogic/exploding && !sleepMode.done (website rule).
- **Checked**: 390x844: waves 200% -> sea 0.33/0.61/0.87 at 1/3/7 s; + fire 200% shares the screen; waves back to 100% -> sea eases out; screenshots shore / both / firelight. 320x568 firelight, 1024x1366 shoreline. Full moon (24 Dec 2026 23:00): shimmer volume 0.1 per s to 1 at 10 s; Sleep Paralysis -> gone in ~3 s; back to Eigengrau -> fades in; still water (morning mode) -> gone; Distraction keeps it; 10 Dec (not full): no shimmer, no note. iOS export OK.
- **Files**: mobile/app/index.tsx, mobile/src/audio/engine.ts, mobile/src/visual/visualHtml.ts (generated), mobile/tools/visual/visual.js, mobile/tools/sound/shimmer.py (new), mobile/assets/sound/shimmer.m4a (new)

## Iteration — Round 354 (app): "circle with sun" app icon and splash
- **Commit**: f8d33cbd5428e213aff75ea00eb887ea016612ce (working copy on top)
- **Date**: 2026-12-18T15:09:44Z
- **Changes**: tools/icons/make_app_icons.py (new; orbit geometry/colours from /app/scripts/make_icons.py) writes assets/images icon.png (1024 RGB opaque, 700 px framing, orbit 1/64 wide stamped smooth, dotted back half, sun 1.4x), adaptive-icon.png (orbit + glow inside the ~66% launcher safe zone), splash-image.png (logo centred, 760 framing), favicon.png (48). All on #16171B (22,23,27), the logo's grey. app.json: android adaptiveIcon and splash backgroundColor #232323 -> #16171B. eas.json untouched.
- **Checked**: icon proofs at 180/120/80/58/40 px (orbit and sun read), iOS rounded-corner and Android circle masks, no alpha channel; expo config resolves; iOS export OK.
- **Files**: mobile/app.json, mobile/assets/images/{icon,adaptive-icon,splash-image,favicon}.png, mobile/tools/icons/make_app_icons.py

## Iteration — Round 357 (app): mute in options
- **Commit**: 60b6dedc041fd1839497596ca9dfbdd84a36c3f1 (working copy on top; website Round 357 uncommitted in frontend/src/{Stage.js,audio.js,App.css})
- **Date**: 2027-01-01T20:29:37Z
- **Changes**: engine.ts hushed/setHushed + muteFor(name): instant 0 on every layer, drip and chime, on top of (separate from) wait's hush ramp, the Eigengrau volume and the Distraction mix; alarmbirds layers never muted and nothing muted while alarmFull (the alarm rising). index.tsx: session state muted, ModeItem "mute"/"unmute" (testID mute-button) right after "pause effects and noise". ui.tsx ModeItem soft prop (on = soft gold #fde68a word with glow + lit dot, no pill), Press selected -> accessibilityState; ModeItem dots get testID `${testID}-dot`. Controls.tsx options label lists "mute".
- **Checked**: 390x844, 320x568, 1024x1366: mute -> "unmute" rgb(253,230,138), dot lit, eigengrau player volume 1.00 -> 0.00 at once, back to 1.00 on unmute; panel on screen (320 scrolls as before). iOS export OK.
- **Files**: mobile/src/audio/engine.ts, mobile/app/index.tsx, mobile/src/components/ui.tsx, mobile/src/components/Controls.tsx
