// The Stage: a mirror of /app/frontend/src/Stage.js for the iPhone.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { engine } from "@/src/audio/engine";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS, fmtLeft, idx } from "@/src/data";
import { Visual, type VisualHandle } from "@/src/visual/Visual";
import { useAwake } from "@/src/hooks/useAwake";
import { useJourney } from "@/src/hooks/useJourney";
import { sidesOpen, useMoon, useSecretHour, useSides, useSunSync } from "@/src/hooks/useSky";
import { useSleepModeCountdown } from "@/src/hooks/useSleep";
import { useStored } from "@/src/hooks/useStored";
import { Scaled, useUiScale } from "@/src/hooks/useUiScale";
import { NhsLink, NightSide, SecretRow, WakeSide } from "@/src/components/Sides";
import { StoryBook } from "@/src/components/Distraction";
import { AwakeCorner, Footer, OptionsLink, OptionsPanel, RotateCorner, SleepCorner, SleepPanel, SunPlace } from "@/src/components/Controls";
import { AboutText, AlarmDim, type Box, JourneyEnd, KindLine, Lift, MoonVeil, PaintingName, TimeLine } from "@/src/components/Overlays";
import { LegalPanel } from "@/src/components/Panels";
import { SunCalendar } from "@/src/components/SunCalendar";
import { FullMoonGlow } from "@/src/components/FullMoon";
import { ModeItem, Press } from "@/src/components/ui";
import { SideLinks, type Side } from "@/src/components/SideSwitch";
import { SkyArc } from "@/src/components/SkyArc";
import { RaveLayer } from "@/src/components/Rave";
import { TINGLE, Zoom } from "@/src/components/Tingle";
import { storage } from "@/src/utils/storage";
import { fonts, makeStyles } from "@/src/theme";

const AMBIENT = ["eigengrau", "dream", "parasomnia", "phosphenes", "milkyway"];
// Round 324: braindance's sound is the secret beat (started below), so the mode itself is silent
// Round 334: distraction has no mode loop of its own; its four noises play from the engine
const soundFor = (id: string) => (id === "braindance" || id === "distraction" ? null : AMBIENT.includes(id) ? "eigengrau" : id);

export default function Stage() {
  const st = useStyles();
  // iPad: controls are laid out in phone points and scaled up (phones: s = 1, unchanged)
  const ui = useUiScale();
  const safe = useSafeAreaInsets();
  const insets = { top: safe.top / ui.s, bottom: safe.bottom / ui.s };
  const visual = useRef<VisualHandle>(null);
  // Round 261: every arrival starts on Eigengrau with the sleepless options open. Round 298: unless the sky has closed the
  // sleepless side (daylight), then on good morning with the wakened options open
  // Round 300: Eigengrau is on both sides, so every arrival is on Eigengrau again, day and night
  const [index, setIndex] = useState(() => idx("eigengrau"));
  const id = EFFECTS[index].id;
  const [acidUnlocked, setAcidUnlocked] = useState(false);
  const [raving, setRaving] = useState(false);
  const [sleepMins, setSleepMins] = useStored<number>("sleep-site-fade-mins", 60, (v) => v >= 5 && v <= 180);
  // Round 253: "wait" silences all sound, remembered on the device
  const [wait, setWait] = useStored<boolean>("eigengrau-wait", false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [aboutN, setAboutN] = useState(0);
  // Round 269: the first-open about text appears at once, above the opening fade; later showings fade in as before
  const [aboutFirst, setAboutFirst] = useState(false);
  // Round 287: the options panel and the about text never overlap: opening one closes the other
  const [optsOpen, setOptsOpen] = useState(false);
  const [arcEnds, setArcEnds] = useState({ l: 70, r: 64 });
  const showAbout = () => { setOptsOpen(false); setAboutFirst(false); setAboutN(Date.now()); };
  // Round 317: the faint line ("look away", Round 331) follows the about text as it goes, but not when options closed it
  const [timeLine, setTimeLine] = useState<{ x: number; y: number } | null>(null);
  const aboutSpot = useRef<{ x: number; y: number } | null>(null), aboutWas = useRef(false), byOptions = useRef(false);
  const optsNow = useRef(optsOpen);
  optsNow.current = optsOpen;
  useEffect(() => { if (optsOpen) { byOptions.current = true; setTimeLine(null); setAboutFirst(false); setAboutN(0); } }, [optsOpen]);
  useEffect(() => {
    if (aboutN) { aboutWas.current = true; byOptions.current = false; setTimeLine(null); return; }
    // a moment's wait, so a list that changes with a just-picked mode has settled before the line finds its place
    const at = aboutWas.current && !byOptions.current ? aboutSpot.current : null;
    aboutWas.current = false; byOptions.current = false;
    if (!at) return;
    const t = setTimeout(() => { if (!optsNow.current) setTimeLine(at); }, 600);
    return () => clearTimeout(t);
  }, [aboutN]);
  const [wakeFade, setWakeFade] = useState(0);
  const [optsSide, setOptsSide] = useState<Side | null>(() => (sidesOpen().night ? "night" : "morning"));
  const [painting, setPainting] = useState<{ n: number; at: number } | null>(null);

  // Round 255: while "keep" is on, the screen doesn't dim or lock; off lets it dim normally again
  useEffect(() => {
    if (!full) return;
    activateKeepAwakeAsync("eigengrau-keep").catch(() => {});
    return () => { deactivateKeepAwake("eigengrau-keep").catch(() => {}); };
  }, [full]);
  // Round 252: the very first time the app is opened, the about text surfaces once by itself; remembered on the device
  useEffect(() => {
    storage.getItem("eigengrau-about-shown", false).then((seen) => {
      if (seen) return;
      setAboutFirst(true);
      setAboutN(Date.now());
      storage.setItem("eigengrau-about-shown", true);
    });
  }, []);

  const morningSide = MORNING_MODES.includes(id);
  const nowSleep = id === "milkyway";
  const sleepMode = useSleepModeCountdown(nowSleep, sleepMins);
  const bright = morningSide || id === "phosphenes";
  const goSide = useCallback((to: string) => { setIndex(idx(to)); setWakeFade(Date.now()); }, []);
  // the side's UI is decided below once the sky is known (Round 300: by day Eigengrau belongs to the wakened side)
  // Round 313 (replaces Round 306): "secrets" (Round 325, was "activate secrets") opens every mode on both sides and shows the
  // secret row, day or night, for this visit only (never saved); off again lets the sky decide (and moves gently off a closed side)
  const skySides = useSides();
  const [override, setOverride] = useState(false);
  const sides = useMemo(() => (override ? { night: true, morning: true } : skySides), [override, skySides]);
  // Round 310 (website): by day a secret mode also keeps the wakened side (and its list) open; it used to close the lists
  const wakeUi = morningSide || ((id === "eigengrau" || ACID_MODES.includes(id)) && !sides.night);
  const here: Side = wakeUi ? "morning" : "night";
  const opts = optsSide === here;
  // options close whenever the side changes by any other means (double-tap, sunrise or sunset)
  useEffect(() => { setOptsSide((o) => (o === here ? o : null)); }, [here]);
  // Round 298: the sky decides which sides are open; the closed one can be looked at, faded, but not picked
  const sidesRef = useRef(sides);
  sidesRef.current = sides;
  const skyHour = useSecretHour();
  // Round 311 (the app's S key): a long press on the sundial reveals the secret modes (Round 325: in their own row above the
  // options link) until it is long-pressed again; it never rings the hourly bell (that follows skyHour only)
  const [secretPeek, setSecretPeek] = useState(false);
  const secretsShown = skyHour || secretPeek || override;
  // Round 325 (website Stage): 5 minutes after secrets or the long press revealed them, the row fades away and "secrets"
  // switches itself off (the sky decides again); a playing secret mode keeps playing. A long press while on restarts the 5 minutes
  const [secretsRenew, setSecretsRenew] = useState(0);
  const [secretsGoing, setSecretsGoing] = useState(false);
  useEffect(() => {
    setSecretsGoing(false);
    if (!override && !secretPeek) return;
    const t = setTimeout(() => setSecretsGoing(true), 300000 * ((globalThis as any).__secretScale || 1));
    return () => clearTimeout(t);
  }, [override, secretPeek, secretsRenew]);
  // Round 327: revealing again (secrets, the long press, or a long press while on) restarts the row at full brightness
  const [revealAt, setRevealAt] = useState(0);
  useEffect(() => { if (override || secretPeek) setRevealAt(Date.now()); }, [override, secretPeek, secretsRenew]);
  useEffect(() => {
    if (!secretsGoing) return;
    const t = setTimeout(() => { setOverride(false); setSecretPeek(false); }, 1200);
    return () => clearTimeout(t);
  }, [secretsGoing]);
  const closedSide: Side | null = !sides.night ? "night" : !sides.morning ? "morning" : null;
  // Round 301: if a peeked side opens while it is showing, the list stays and brightens into life
  const [peekSide, setPeekSide] = useState<Side | null>(null);
  const peek = !!peekSide;
  const setPeek = (v: boolean) => setPeekSide(v ? closedSide : null);
  useEffect(() => { setPeekSide((p) => (p && closedSide === null ? p : null)); }, [closedSide]);
  // Round 301: the wakened side brightens gently (about 6 s) as it opens before sunrise
  const [bloom, setBloom] = useState(0);
  const wasMorning = useRef(sides.morning);
  useEffect(() => {
    if (sides.morning && !wasMorning.current) setBloom(Date.now());
    wasMorning.current = sides.morning;
  }, [sides.morning]);
  // Round 301: one soft bell as the secret modes appear on the hour; silent while paused, an alarm waits, or in the background
  const wasSecret = useRef(skyHour);
  useEffect(() => {
    if (skyHour && !wasSecret.current && !wait && !awake.waiting) engine.chime();
    wasSecret.current = skyHour;
  }, [skyHour]); // eslint-disable-line react-hooks/exhaustive-deps
  const tapSide = (side: Side) => {
    if (side === closedSide) { setOptsSide(null); setPeekSide((p) => (p ? null : closedSide)); return; }
    setPeek(false);
    if (side === here) { setOptsSide((o) => (o === side ? null : side)); return; }
    setOptsSide(side);
    goSide(side === "night" ? "eigengrau" : "morning");
  };

  // Round 231: "sleep" (Milky Way) and "awake" (rising music) are never on together; choosing one gently ends the other
  const leaveMilkyway = useCallback(() => setIndex((i) => (EFFECTS[i].id === "milkyway" ? idx("eigengrau") : i)), []);
  const [rotateMins, setRotateMins] = useStored<number>("eigengrau-rotate-mins", 2, (v) => [1, 2, 3, 5].includes(v));
  // Round 272: after You Made It, the whole app fades out (picture and sound); a tap brings it back
  const [journeyEnded, setJourneyEnded] = useState(false);
  useEffect(() => { if (legalOpen || journeyEnded) setTimeLine(null); }, [legalOpen, journeyEnded]);
  const journey = useJourney({ effectId: id, setIndex, goSide, mins: rotateMins, sides, onEnd: () => setJourneyEnded(true) });
  // Round 298: when the sky closes the side being shown, move gently to the open side (the countdown and secret modes are on no side)
  // Round 326: only when sunrise/sunset (or secrets switching off) actually changes the sides, so a mode picked from a faded list keeps playing
  useEffect(() => {
    if (id === "milkyway" || id === "eigengrau" || ACID_MODES.includes(id)) return;
    if (morningSide && !sides.morning) goSide("eigengrau");
    else if (!morningSide && !sides.night) goSide("morning");
  }, [sides.night, sides.morning]); // eslint-disable-line react-hooks/exhaustive-deps
  // "awake" (and its alarm) also brings up the morning side with the usual fade, leaving Milky Way behind
  const awakeOn = useRef(false);
  // Round 298: the alarm only crosses to the morning side once the sky has opened it
  const toMorning = () => { journey.stop(); if (!morningSide && sidesRef.current.morning) goSide("morning"); else leaveMilkyway(); };
  // the wake alarm also lifts "pause", so the music can rise
  const awake = useAwake(false, () => { setWait(false); setJourneyEnded(false); toMorning(); });
  // Round 324 (website useAlarmBirds): as the gentle wakeup alarm rises, Dawn Chorus birdsong fades in over the same rise time;
  // not while Dawn Chorus already plays or while paused; it fades out over about 12 s after the rise
  const alarmBirds = awake.on && !wait && id !== "chorus";
  useEffect(() => {
    if (!alarmBirds) return;
    engine.startAlarmBirds(awake.mins * 60);
    return () => engine.stopAlarmBirds();
  }, [alarmBirds]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 287 (website Round 284): setting an alarm gently turns off the sleep countdown and rotate
  useEffect(() => { if (awake.waiting) { journey.stop(); leaveMilkyway(); } }, [awake.waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  awakeOn.current = awake.on;
  const awakeWaiting = useRef(false);
  awakeWaiting.current = awake.waiting;
  // Round 261: sun and moon sync are always on
  useSunSync({ morningSide, goSide });
  const moon = useMoon();

  // sound: music starts as soon as the app opens (unless "wait" is on); on the web the browser needs a first tap
  useEffect(() => {
    storage.getItem("eigengrau-wait", false).then((w) => { engine.setMuted(!!w, true); if (Platform.OS !== "web") engine.start(); });
  }, []);
  useEffect(() => { engine.setMuted(wait); }, [wait]);
  // Round 324 (website braindance.js useBraindance): picking braindance turns on the secret beat; leaving stops it, if braindance
  // started it. Its visuals follow the beat recording's position (re-sent every 2 s; the WebView counts the sixteenths between)
  const brain = id === "braindance" && acidUnlocked;
  useEffect(() => {
    if (!brain) return;
    const mine = !engine.beatOn();
    if (mine) engine.startBeat();
    const v = visual.current;
    const sync = () => { const pos = engine.beatPos(); v?.send({ t: "beat", on: pos !== null, pos: pos ?? 0, age: engine.beatAge() ?? 0 }); };
    sync();
    const iv = setInterval(sync, 2000);
    return () => { clearInterval(iv); v?.send({ t: "beat", on: false }); if (mine && engine.beatOn()) engine.stopBeat(); };
  }, [brain]);
  // Round 324 (website useAcidSquelch): the acid squelch plays with the acid rave, silent while pause effects and noise is on
  useEffect(() => {
    if (!raving || wait) return;
    engine.startSquelch();
    return () => engine.stopSquelch();
  }, [raving, wait]);
  useEffect(() => { engine.setMode(soundFor(id)); }, [id]);
  // Round 353 (website Stage useFullMoonShimmer): a faint shimmer over the music on full-moon nights (same rule as the silver
  // glow), only while the music plays (not the quiet modes or after the Sleep countdown) and only on the sleepless side
  const shimmer = moon.name === "full moon" && here === "night" && !MORNING_MODES.includes(id) && !["paralysis", "hypnagogic", "exploding"].includes(id) && !sleepMode.done;
  useEffect(() => { engine.setShimmer(shimmer); }, [shimmer]);
  useEffect(() => () => engine.setShimmer(false), []);
  // Round 334/335 (website useDistraction): distraction's noises play while it is the mode, and keep playing under a sleep
  // countdown started from it (whichever is quieter wins in the engine); the 30 minute sleep fade starts with them
  // (worked out during render, so going from distraction into the countdown never stops and restarts the noises)
  const carry = useRef({ prev: id, on: false });
  if (carry.current.prev !== id) carry.current = { prev: id, on: id === "milkyway" && carry.current.prev === "distraction" };
  const distracting = id === "distraction" || (nowSleep && carry.current.on);
  useEffect(() => {
    if (!distracting) return;
    engine.startDistraction();
    return () => engine.stopDistraction();
  }, [distracting]);
  // Round 333: the wakeup alarm rises at full volume, whatever the story book's Eigengrau volume
  useEffect(() => { engine.alarmFull = awake.on; engine.setHushed(engine.hushed); }, [awake.on]);
  // Round 357: mute, for this session (separate from pause, the volume and the Distraction mix)
  const [muted, setMuted] = useState(false);
  useEffect(() => { engine.setHushed(muted); }, [muted]);
  // Round 267: when the sleep countdown ends the sound fades to silence, but the player keeps running silently,
  // so iOS keeps the app alive in the background and a wake alarm can still go off on a locked phone
  useEffect(() => { if (sleepMode.done) engine.rampOut(0, 20); }, [sleepMode.done]);
  useEffect(() => { if (!nowSleep && !awakeOn.current && !awakeWaiting.current) engine.rampOut(1, 2); }, [nowSleep]);
  useEffect(() => {
    engine.onEvent = (e) => visual.current?.send({ t: e.k === "jolt" ? "jolt" : "flash", strong: !!e.strong });
    return () => { engine.onEvent = null; };
  }, []);
  useEffect(() => { visual.current?.send({ t: "mode", id }); }, [id]);
  // Round 353 (website distraction.js): the visuals follow the Distraction mix (waves above 100% lean to the shore, fire to firelight)
  useEffect(() => {
    const sync = () => visual.current?.send({ t: "mix", mix: engine.mix });
    sync();
    return engine.onDistraction(sync);
  }, []);
  useEffect(() => { visual.current?.send({ t: "rave", on: raving }); }, [raving]);
  // Round 309: the beat keeps playing on both sides (it is no longer stopped on the wakened side)
  useEffect(() => { if (!acidUnlocked && ACID_MODES.includes(id)) setIndex(0); }, [acidUnlocked, id]);
  useEffect(() => { if (!raving) return; const t = setTimeout(() => setRaving(false), 8000); return () => clearTimeout(t); }, [raving]);
  const unlock = () => { if (Platform.OS === "web") engine.unlock(); };
  useEffect(() => {
    if (Platform.OS !== "web") return;
    window.addEventListener("pointerdown", unlock, true);
    return () => window.removeEventListener("pointerdown", unlock, true);
  }, []);

  // Round 217: a double-tap anywhere (not on a control) switches gently between night and morning
  const lastTap = useRef(0);
  const onBackTap = () => {
    const t = Date.now();
    if (t - lastTap.current < 350) {
      lastTap.current = 0; setOptsSide(null);
      // Round 298: never onto a side the sky has closed
      if (sides[wakeUi ? "night" : "morning"]) goSide(wakeUi ? "eigengrau" : "morning");
    } else lastTap.current = t;
  };

  const showNight = (opts && !wakeUi && sides.night && !peek) || peekSide === "night";
  const showWake = (opts && wakeUi && !peek) || peekSide === "morning";
  const colW = Math.min(290, ui.w - 150);
  // Round 267: pause / rotate modes / full screen sit side by side just above the corners on every screen
  // (the longer labels leave no room between them); on phones the three words are a touch smaller to fit one line
  const narrow = ui.w < 480;
  // Round 267 addition: "pause music" is longer, so on phones the row scales with the screen width (19 at 390)
  // Round 273: "rotate through modes" and "full screen mode" are longer still; on phones the row wraps onto two lines
  // (pause mode and rotate through modes, then full screen mode), so the mode lists end a line higher
  // Round 287: with the controls under "options", the lists can run down to just above the link
  // Round 325: with the secret row showing (it sits just above the options link) the lists end above it
  const rowShown = secretsShown && !optsOpen;
  // Round 349: the secrets row now sits just above the eigengrau line, under the lists' usual end
  const colBottom = 98;
  const [markW, setMarkW] = useState(120);
  // Round 345 (website): option text about 25% smaller (24 -> 18 on iPad, 22 -> 16 or less on phones)
  // Round 349: about 20% smaller again (iPad 18 -> 14, phones 16 -> 13, never under 11)
  const panelBig = Math.max(11, Math.round(0.6 * (narrow ? Math.min(22, Math.floor(ui.w / 18)) : 24)));
  const colWidth = Math.min((ui.w - 36) / 2, colW * TINGLE);
  const pick = (i: number) => {
    journey.stop();
    // Round 300: Eigengrau can be picked from either list (even a faded one), day or night, and stays on the open side
    if (EFFECTS[i].id === "eigengrau") { setPeek(false); setOptsSide(sides.night ? "night" : "morning"); setIndex(i); showAbout(); return; }
    if (ACID_MODES.includes(EFFECTS[i].id)) setAcidUnlocked(true);
    // Round 335: picking distraction again while it plays restarts its 30 minute sleep fade
    if (EFFECTS[i].id === "distraction" && id === "distraction") engine.restartFade();
    // choosing "Eigengrau" also surfaces the about text, as tapping the eigengrau mark does;
    // Round 276: any other mode closes it, so small phones are never blocked
    if (EFFECTS[i].id === "eigengrau") showAbout(); else { setAboutFirst(false); setAboutN(0); }
    if (MORNING_MODES.includes(EFFECTS[i].id) !== morningSide) goSide(EFFECTS[i].id); else setIndex(i);
  };
  // Round 311: long press on the sundial: show (or hide) the secret row; Round 325: while "secrets" is on it restarts the 5 minutes
  const toggleSecret = () => {
    Haptics.selectionAsync().catch(() => {});
    if (override) { setSecretPeek(true); setSecretsRenew((n) => n + 1); return; }
    setSecretPeek((p) => !p);
  };
  const revealAcid = () => { setAcidUnlocked(true); setRaving(true); };
  // Round 321 (website Stage startAcid / acid item): "acid" in the secret list starts the rave (never during a sleep countdown),
  // picking it again while it runs stops it; otherwise it ends by itself after 8 s
  const [raveN, setRaveN] = useState(0);
  const acid = { on: raving, toggle: () => { if (raving) { setRaving(false); return; } if (nowSleep) return; setAcidUnlocked(true); setRaveN((n) => n + 1); setRaving(true); } };
  const col = (right: boolean) => [st.col, { top: insets.top + 92, bottom: insets.bottom + colBottom, width: colWidth }, right ? { right: 12 } : { left: 12 }];
  // Round 317: what the faint line ("look away") must never cover: the open lists (with their notes), the NHS link / statuses,
  // the sundial, its time label and the top links (the top band), and the options link and mark (the bottom band)
  const [listH, setListH] = useState({ night: 0, wake: 0 });
  const [statusBox, setStatusBox] = useState<Box | null>(null);
  const colTop = insets.top + 92, colMax = ui.h - insets.bottom - colBottom - colTop, lineFloor = ui.h - insets.bottom - 100;
  const avoid = useMemo(() => [
    { x: 0, y: 0, w: ui.w, h: insets.top + 96 },
    { x: 0, y: lineFloor, w: ui.w, h: ui.h - lineFloor },
    ...(showNight ? [{ x: 12, y: colTop, w: colWidth, h: Math.min(listH.night, colMax) }] : []),
    ...(showWake ? [{ x: ui.w - 12 - colWidth, y: colTop, w: colWidth, h: Math.min(listH.wake, colMax) }] : []),
    ...(statusBox && !showNight && (!!NHS[id] || nowSleep || awake.on) ? [statusBox] : []),
  ], [ui.w, ui.h, insets.top, lineFloor, showNight, showWake, colTop, colWidth, colMax, listH, statusBox, id, nowSleep, awake.on]);

  const about = (
    <AboutText n={aboutN} instant={aboutFirst} onDone={() => { setAboutN(0); setAboutFirst(false); }} onSpot={(p) => { aboutSpot.current = p; }} beside={showNight ? { left: 12 + colWidth + 14, top: insets.top + 96, small: ui.w < 480 }
      // Round 301: with the wakened list open (Eigengrau by day), the text sits to its left
      : showWake ? { left: 16, right: 12 + colWidth + 14, top: insets.top + 96, small: ui.w < 480 } : undefined}>
    </AboutText>
  );
  return (
    <View style={[st.root, id === "hypnagogic" || id === "exploding" ? st.black : null]} onTouchStart={unlock} testID="visualiser-stage">
      <StatusBar hidden={full} style="light" />
      <Visual ref={visual} onMessage={(m) => {
        if (m.t === "painting") setPainting({ n: m.n, at: Date.now() });
      }} />
      {/* Round 261: moon darkening for night modes, but not Eigengrau */}
      <MoonVeil opacity={!morningSide && id !== "eigengrau" ? 0.45 * (1 - moon.lit) : 0} />
      {/* Round 347: full-moon nights glow a little silver on the sleepless side (never the sunrise side) */}
      {moon.name === "full moon" && here === "night" && <Scaled pointerEvents="none"><FullMoonGlow top={insets.top + 76} width={ui.w} /></Scaled>}
      {raving && <RaveLayer key={raveN} />}
      {wakeFade > 0 && <Lift key={wakeFade} ms={7000} color="#050508" testID="morning-fade" />}
      <AlarmDim on={awake.waiting} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onBackTap} testID="stage-tap-layer" accessibilityLabel="double-tap to switch between night and morning" />
      {id === "madeit" && <Scaled><KindLine hidden={aboutN > 0} editable={opts} /></Scaled>}

      <Scaled>
        {showNight && (
          <ScrollView style={col(false)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="night-column"
            onContentSizeChange={(_, h) => setListH((l) => (l.night === h ? l : { ...l, night: h }))}>
            <Pressable onPress={onBackTap} testID="night-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <NightSide heading={false} bright={bright} activeId={id} onSelect={pick} onRevealAcid={revealAcid}
                  faded={closedSide === "night" && peek} nowSleep={nowSleep} sleepMins={sleepMins} setSleepMins={setSleepMins} sleepLeft={sleepMode.left} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}
        {showWake && (
          <ScrollView style={col(true)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="wake-column"
            onContentSizeChange={(_, h) => setListH((l) => (l.wake === h ? l : { ...l, wake: h }))}>
            <Pressable onPress={onBackTap} testID="wake-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <WakeSide heading={false} activeId={id} onSelect={pick} faded={closedSide === "morning"} bloom={bloom} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}

        {id === "eyelid" && <PaintingName p={painting} top={insets.top + 64} />}
        {!aboutFirst && about}
        {/* the NHS link and running statuses stay readable and never fade */}
        {!showNight && (!!NHS[id] || nowSleep || awake.on) && (
          <View style={[st.status, bright && st.statusBright, { top: insets.top + 96, width: Math.min(260, ui.w - 180) }]} pointerEvents="box-none" testID="status-stack"
            onLayout={(e) => { const { x, y, width, height } = e.nativeEvent.layout; setStatusBox({ x, y, w: width, h: height }); }}>
            <NhsLink id={id} />
            {nowSleep && <SleepPanel sleep={false} live mins={sleepMins} setMins={setSleepMins} leftMs={sleepMode.left} onToggle={() => {}} />}
            {awake.on && <Text style={st.rising} testID="awake-status">rising · {fmtLeft(awake.left)}</Text>}
          </View>
        )}
        {/* Round 303: create a sleep countdown, pause effects and noise, cycle through zones (Round 308), full screen, set a gentle wakeup alarm (Round 308). Round 299: Round 289: Round 288: Round 287: every bottom control sits under one "options" link; tapping it again or outside closes the panel */}
        {optsOpen && <Pressable style={StyleSheet.absoluteFill} onPress={() => setOptsOpen(false)} testID="modal-options-backdrop" accessibilityLabel="close the options" />}
        {/* Round 335: the options panel stays below the sundial and the side links (it scrolls on short screens such as 320 x 568) */}
        {optsOpen && (
          <OptionsPanel bottom={insets.bottom + 58} maxHeight={ui.h - insets.bottom - 58 - colTop + 4}>
            {/* Round 272: a second tap turns the countdown off; starting it switches rotate and the alarm off */}
            <SleepCorner big={panelBig} on={nowSleep} mins={sleepMins} setMins={setSleepMins}
              onPress={() => { awake.stop(); journey.stop(); setAboutN(0); if (nowSleep) leaveMilkyway(); else { if (awake.alarm) awake.setAlarm(""); if (morningSide) goSide("milkyway"); else setIndex(idx("milkyway")); } }} />
            <ModeItem label="pause effects and noise" active={wait} big={panelBig} color="#c2510f" glow testID="wait-button"
              a11y="pause effects and noise: silence all sound. tap again to bring it back." onPress={() => setWait((w) => !w)} />
            {/* Round 357: mute silences Eigengrau's sound at once while the visuals keep moving; the wakeup alarm still rings */}
            <ModeItem label={muted ? "unmute" : "mute"} active={muted} soft big={panelBig} color="#c2510f" testID="mute-button" onPress={() => setMuted((m) => !m)}
              a11y={muted ? "unmute: Eigengrau is muted. Tap to bring the sound back." : "mute: silence Eigengrau's sound at once. The visuals keep moving and the wakeup alarm still rings."} />
            {/* Round 263: a slow journey through every mode; starting it switches the countdown and the alarm off */}
            <RotateCorner big={panelBig} on={journey.on} mins={rotateMins} setMins={setRotateMins}
              onPress={() => { if (!journey.on) { awake.stop(); awake.setAlarm(""); setJourneyEnded(false); } journey.toggle(); }} />
            <ModeItem label="full screen" active={full} big={panelBig} color="#c2510f" beat testID="keep-button"
              a11y={full ? "full screen is on. tap again to return." : "full screen: fill the whole screen. tap again to return."} onPress={() => setFull((f) => !f)} />
            <AwakeCorner big={panelBig} awake={awake} />
            {/* Round 339/343: sunset & sunrise to the calendar, near the wakeup alarm */}
            <SunCalendar big={panelBig} />
            {/* Round 333: story book, between the wakeup alarm and secrets */}
            <StoryBook big={panelBig} />
            {/* Round 313/314/325 ("activate everything" -> "activate secrets" -> "secrets", now last): for this visit, 5 minutes at a time;
                glows slowly while on (one breath every 5 s, steady with reduced motion); toggling keeps the current side's list open */}
            <ModeItem label="secrets" active={override} big={panelBig} color="#c2510f" glow pace={2500} glowId="activate-secrets-glow" testID="activate-secrets-button" onPress={() => { setOptsSide(here); setOverride((o) => !o); }}
              a11y={override ? "secrets is on: the secret modes show above the options link and every mode is open. tap to let the sky decide again." : "secrets: show the secret modes above the options link and open every mode on both sides, day or night, for 5 minutes."} />
            {/* Round 305: how the sundial is placed, with "reset to timezone" / "use my location" */}
            <SunPlace />
          </OptionsPanel>
        )}
        {rowShown && <SecretRow key={revealAt} dimSecs={override || secretPeek ? 300 * ((globalThis as any).__secretScale || 1) : 0} activeId={id} acid={acid} onSelect={pick} bottom={insets.bottom + 54} small={narrow} leaving={secretsGoing && !skyHour} />}
        <SideLinks open={opts ? here : null} bright={bright} top={insets.top + 54} onTap={tapSide} onLongSleepless={revealAcid} closed={closedSide} peek={peek} bloom={bloom}
          onEnds={(k, d) => setArcEnds((e) => (Math.abs(e[k] - d) < 1 ? e : { ...e, [k]: d }))} />
        {/* Round 260/268: the real sun or moon on a faint sundial arc. Round 295 (website Round 294): it sits just above the top
            labels' line and reaches to above their middles (the NHS link is always below it); drawn after the links so a tap near
            the arc's ends reaches the sun or moon */}
        <SkyArc moon={moon} left={Math.max(24, arcEnds.l)} right={Math.max(24, arcEnds.r)} base={insets.top + 40} bright={bright}
          secret={secretPeek || override} renew={override} onSecret={toggleSecret} />
        {/* Round 351 (website): the eigengrau mark is centred again; "options" moved to the bottom-right corner beside "notices" */}
        <View style={[st.markWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
          <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== markW) setMarkW(w); }}>
            <Press style={[st.mark, narrow && st.markNarrow, bright ? st.markBright : null]} onPress={showAbout} onLongPress={() => engine.toggleBeat()}
              testID="eigengrau-mark" label="eigengrau: show the about text">
              <Text style={[st.markText, narrow && st.markTextNarrow, aboutN > 0 && st.markOn]}>eigengrau</Text>
            </Press>
          </View>
        </View>
        {/* Round 340/343/351: the charity line (left), and "options" + "notices" (right), small in the footer beside the mark */}
        <Footer aboutOn={aboutN > 0} onLegal={() => setLegalOpen(true)} bottom={insets.bottom + 12} width={Math.max(40, (ui.w - markW) / 2 - 16)} bright={bright} tight={ui.w < 360}
          options={<OptionsLink open={optsOpen} glow={nowSleep || !!awake.alarm} override={override} bright={bright} small={narrow} tight={ui.w < 360} onPress={() => setOptsOpen((o) => !o)} />} />
      </Scaled>
      {timeLine && (
        <Scaled pointerEvents="none"><TimeLine at={timeLine} avoid={avoid} width={ui.w} floor={lineFloor - 8} bright={bright} onDone={() => setTimeLine(null)} /></Scaled>
      )}
      <Lift ms={7000} delay={600} testID="welcome-fade" />
      {aboutFirst && <Scaled>{about}</Scaled>}
      <JourneyEnd on={journeyEnded} onDone={() => setJourneyEnded(false)} />
      <LegalPanel open={legalOpen} onClose={() => setLegalOpen(false)} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface, overflow: "hidden" },
  black: { backgroundColor: c.black },
  col: { position: "absolute" },
  colInner: { paddingBottom: 12 },
  status: { position: "absolute", left: 12, gap: 10, alignItems: "flex-start" },
  statusBright: { backgroundColor: c.brightBg, borderRadius: 14, padding: 10 },
  rising: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 0.6, color: c.wakeTimerBold, paddingVertical: 4 },
  bl: { position: "absolute", left: 14 },
  br: { position: "absolute", right: 14 },
  brightBox: { backgroundColor: c.brightBg, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 6 },
  row: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  rowInner: { flexDirection: "row", gap: 0, alignItems: "flex-start" },
  markWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  markNarrow: { paddingHorizontal: 6 },
  markTextNarrow: { fontSize: 11, letterSpacing: 2.6 },
  mark: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, minHeight: 40, justifyContent: "center" },
  markBright: { backgroundColor: c.brightBg },
  markText: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 3.4, color: c.mark },
  markOn: { color: "rgba(235,225,255,0.95)", letterSpacing: 3.9 },
}));
