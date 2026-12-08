// The Stage: a mirror of /app/frontend/src/Stage.js for the iPhone.
import { useCallback, useEffect, useRef, useState } from "react";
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
import { NhsLink, NightSide, WakeSide } from "@/src/components/Sides";
import { AboutLinks, AwakeCorner, OptionsLink, OptionsPanel, RotateCorner, SleepCorner, SleepPanel, SunPlace } from "@/src/components/Controls";
import { AboutText, AlarmDim, JourneyEnd, KindLine, Lift, MoonVeil, PaintingName } from "@/src/components/Overlays";
import { LegalPanel } from "@/src/components/Panels";
import { ModeItem, Press } from "@/src/components/ui";
import { SideLinks, type Side } from "@/src/components/SideSwitch";
import { SkyArc } from "@/src/components/SkyArc";
import { Hush, OverrideScreen } from "@/src/components/Override";
import { TINGLE, Zoom } from "@/src/components/Tingle";
import { storage } from "@/src/utils/storage";
import { fonts, makeStyles } from "@/src/theme";

const AMBIENT = ["eigengrau", "dream", "parasomnia", "phosphenes", "milkyway"];
const soundFor = (id: string) => (AMBIENT.includes(id) ? "eigengrau" : id);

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
  useEffect(() => { if (optsOpen) { setAboutFirst(false); setAboutN(0); } }, [optsOpen]);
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
  // Round 306 (replaces Round 304): "override" hides everything but a list of the secret modes; the sides always follow the sky
  const sides = useSides();
  const [override, setOverride] = useState(false);
  // Round 310 (website): by day a secret mode also keeps the wakened side (and its list) open; it used to close the lists
  const wakeUi = morningSide || ((id === "eigengrau" || ACID_MODES.includes(id)) && !sides.night);
  const here: Side = wakeUi ? "morning" : "night";
  const opts = optsSide === here;
  // options close whenever the side changes by any other means (double-tap, sunrise or sunset)
  useEffect(() => { setOptsSide((o) => (o === here ? o : null)); }, [here]);
  useEffect(() => { if (!opts) setSecretPeek(false); }, [opts]);
  // Round 298: the sky decides which sides are open; the closed one can be looked at, faded, but not picked
  const sidesRef = useRef(sides);
  sidesRef.current = sides;
  const skyHour = useSecretHour();
  // Round 311 (the app's S key): a long press on the sundial reveals the secret modes in the open list, until it is
  // long-pressed again or the list closes; it never rings the hourly bell (that follows skyHour only)
  const [secretPeek, setSecretPeek] = useState(false);
  const secretHour = skyHour || secretPeek;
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
  // Round 306: turning override on closes the options panel and the about text (the lists stay as they were, hidden)
  useEffect(() => { if (override) { setOptsOpen(false); setAboutFirst(false); setAboutN(0); } }, [override]);
  // picking a secret mode there unlocks it, so it stays in the open list afterwards
  const pickSecret = (i: number) => { journey.stop(); setAcidUnlocked(true); setIndex(i); };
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
  const journey = useJourney({ effectId: id, setIndex, goSide, mins: rotateMins, sides, onEnd: () => setJourneyEnded(true) });
  // Round 298: when the sky closes the side being shown, move gently to the open side (the countdown and secret modes are on no side)
  useEffect(() => {
    if (id === "milkyway" || id === "eigengrau" || ACID_MODES.includes(id)) return;
    if (morningSide && !sides.morning) goSide("eigengrau");
    else if (!morningSide && !sides.night) goSide("morning");
  }, [sides, morningSide, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // "awake" (and its alarm) also brings up the morning side with the usual fade, leaving Milky Way behind
  const awakeOn = useRef(false);
  // Round 298: the alarm only crosses to the morning side once the sky has opened it
  const toMorning = () => { journey.stop(); if (!morningSide && sidesRef.current.morning) goSide("morning"); else leaveMilkyway(); };
  // the wake alarm also lifts "pause", so the music can rise
  const awake = useAwake(false, () => { setWait(false); setJourneyEnded(false); toMorning(); });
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
  useEffect(() => { engine.setMode(soundFor(id)); }, [id]);
  // Round 267: when the sleep countdown ends the sound fades to silence, but the player keeps running silently,
  // so iOS keeps the app alive in the background and a wake alarm can still go off on a locked phone
  useEffect(() => { if (sleepMode.done) engine.rampOut(0, 20); }, [sleepMode.done]);
  useEffect(() => { if (!nowSleep && !awakeOn.current && !awakeWaiting.current) engine.rampOut(1, 2); }, [nowSleep]);
  useEffect(() => {
    engine.onEvent = (e) => visual.current?.send({ t: e.k === "jolt" ? "jolt" : "flash", strong: !!e.strong });
    return () => { engine.onEvent = null; };
  }, []);
  useEffect(() => { visual.current?.send({ t: "mode", id }); }, [id]);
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
  const colBottom = 98;
  const panelBig = narrow ? Math.min(22, Math.floor(ui.w / 18)) : 24;
  const colWidth = Math.min((ui.w - 36) / 2, colW * TINGLE);
  const pick = (i: number) => {
    journey.stop();
    // Round 300: Eigengrau can be picked from either list (even a faded one), day or night, and stays on the open side
    if (EFFECTS[i].id === "eigengrau") { setPeek(false); setOptsSide(sides.night ? "night" : "morning"); setIndex(i); showAbout(); return; }
    if (ACID_MODES.includes(EFFECTS[i].id)) setAcidUnlocked(true);
    // choosing "Eigengrau" also surfaces the about text, as tapping the eigengrau mark does;
    // Round 276: any other mode closes it, so small phones are never blocked
    if (EFFECTS[i].id === "eigengrau") showAbout(); else { setAboutFirst(false); setAboutN(0); }
    if (MORNING_MODES.includes(EFFECTS[i].id) !== morningSide) goSide(EFFECTS[i].id); else setIndex(i);
  };
  // Round 311: long press on the sundial: show (or hide) the secret modes in the open side's list, which opens if it was closed
  const toggleSecret = () => {
    Haptics.selectionAsync().catch(() => {});
    if (secretPeek) { setSecretPeek(false); return; }
    setPeek(false); setOptsSide(here); setSecretPeek(true);
  };
  const revealAcid = () => { setAcidUnlocked(true); setRaving(true); };
  const col = (right: boolean) => [st.col, { top: insets.top + 92, bottom: insets.bottom + colBottom, width: colWidth }, right ? { right: 12 } : { left: 12 }];

  const about = (
    <AboutText n={aboutN} instant={aboutFirst} onDone={() => { setAboutN(0); setAboutFirst(false); }} beside={showNight ? { left: 12 + colWidth + 14, top: insets.top + 96, small: ui.w < 480 }
      // Round 301: with the wakened list open (Eigengrau by day), the text sits to its left
      : showWake ? { left: 16, right: 12 + colWidth + 14, top: insets.top + 96, small: ui.w < 480 } : undefined}>
      <AboutLinks onLegal={() => setLegalOpen(true)} />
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
      {wakeFade > 0 && <Lift key={wakeFade} ms={7000} color="#050508" testID="morning-fade" />}
      <AlarmDim on={awake.waiting} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onBackTap} testID="stage-tap-layer" accessibilityLabel="double-tap to switch between night and morning"
        accessibilityElementsHidden={override} importantForAccessibility={override ? "no-hide-descendants" : "auto"} aria-hidden={override} />
      {id === "madeit" && <Scaled><Hush on={override}><KindLine hidden={aboutN > 0} editable={opts} /></Hush></Scaled>}

      <Scaled>
       <Hush on={override}>
        {showNight && (
          <ScrollView style={col(false)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="night-column">
            <Pressable onPress={onBackTap} testID="night-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <NightSide heading={false} bright={bright} activeId={id} showAcid={!peek && (acidUnlocked || secretHour)} onSelect={pick} onRevealAcid={revealAcid}
                  faded={closedSide === "night" && peek} secretHour={secretHour && !acidUnlocked} nowSleep={nowSleep} sleepMins={sleepMins} setSleepMins={setSleepMins} sleepLeft={sleepMode.left} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}
        {showWake && (
          <ScrollView style={col(true)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="wake-column">
            <Pressable onPress={onBackTap} testID="wake-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <WakeSide heading={false} activeId={id} onSelect={pick} faded={closedSide === "morning"} bloom={bloom} showSecret={secretHour && !acidUnlocked && !peek} unlocked={acidUnlocked && !peek} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}

        {id === "eyelid" && <PaintingName p={painting} top={insets.top + 64} />}
        {!aboutFirst && about}
        {/* the NHS link and running statuses stay readable and never fade */}
        {!showNight && (!!NHS[id] || nowSleep || awake.on) && (
          <View style={[st.status, bright && st.statusBright, { top: insets.top + 96, width: Math.min(260, ui.w - 180) }]} pointerEvents="box-none" testID="status-stack">
            <NhsLink id={id} />
            {nowSleep && <SleepPanel sleep={false} live mins={sleepMins} setMins={setSleepMins} leftMs={sleepMode.left} onToggle={() => {}} />}
            {awake.on && <Text style={st.rising} testID="awake-status">rising · {fmtLeft(awake.left)}</Text>}
          </View>
        )}
        {/* Round 303: create a sleep countdown, pause effects and noise, cycle through zones (Round 308), full screen, set a gentle wakeup alarm (Round 308). Round 299: Round 289: Round 288: Round 287: every bottom control sits under one "options" link; tapping it again or outside closes the panel */}
        {optsOpen && <Pressable style={StyleSheet.absoluteFill} onPress={() => setOptsOpen(false)} testID="modal-options-backdrop" accessibilityLabel="close the options" />}
        {optsOpen && (
          <OptionsPanel bottom={insets.bottom + 100}>
            {/* Round 272: a second tap turns the countdown off; starting it switches rotate and the alarm off */}
            <SleepCorner big={panelBig} on={nowSleep} mins={sleepMins} setMins={setSleepMins}
              onPress={() => { awake.stop(); journey.stop(); setAboutN(0); if (nowSleep) leaveMilkyway(); else { if (awake.alarm) awake.setAlarm(""); if (morningSide) goSide("milkyway"); else setIndex(idx("milkyway")); } }} />
            <ModeItem label="pause effects and noise" active={wait} big={panelBig} color="#c2510f" glow testID="wait-button"
              a11y="pause effects and noise: silence all sound. tap again to bring it back." onPress={() => setWait((w) => !w)} />
            {/* Round 263: a slow journey through every mode; starting it switches the countdown and the alarm off */}
            <RotateCorner big={panelBig} on={journey.on} mins={rotateMins} setMins={setRotateMins}
              onPress={() => { if (!journey.on) { awake.stop(); awake.setAlarm(""); setJourneyEnded(false); } journey.toggle(); }} />
            <ModeItem label="full screen" active={full} big={panelBig} color="#c2510f" beat testID="keep-button"
              a11y={full ? "full screen is on. tap again to return." : "full screen: fill the whole screen. tap again to return."} onPress={() => setFull((f) => !f)} />
            {/* Round 306: override hides everything but the secret modes (its own screen glows while it is on) */}
            <ModeItem label="override" active={override} big={panelBig} color="#c2510f" testID="override-button" onPress={() => setOverride(true)}
              a11y="override: hide everything but the secret modes. tap override again or anywhere else to come back." />
            <AwakeCorner big={panelBig} awake={awake} />
            {/* Round 305: how the sundial is placed, with "reset to timezone" / "use my location" */}
            <SunPlace />
          </OptionsPanel>
        )}
        <View style={[st.markWrap, { bottom: insets.bottom + 54 }]} pointerEvents="box-none">
          <OptionsLink open={optsOpen} glow={nowSleep || !!awake.alarm} bright={bright} onPress={() => setOptsOpen((o) => !o)} />
        </View>
        <SideLinks open={opts ? here : null} bright={bright} top={insets.top + 54} onTap={tapSide} onLongSleepless={revealAcid} closed={closedSide} peek={peek} bloom={bloom}
          onEnds={(k, d) => setArcEnds((e) => (Math.abs(e[k] - d) < 1 ? e : { ...e, [k]: d }))} />
        {/* Round 260/268: the real sun or moon on a faint sundial arc. Round 295 (website Round 294): it sits just above the top
            labels' line and reaches to above their middles (the NHS link is always below it); drawn after the links so a tap near
            the arc's ends reaches the sun or moon */}
        <SkyArc moon={moon} left={Math.max(24, arcEnds.l)} right={Math.max(24, arcEnds.r)} base={insets.top + 40} bright={bright}
          secret={secretPeek} onSecret={toggleSecret} />
        <View style={[st.markWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
          <Press style={[st.mark, bright ? st.markBright : null]} onPress={showAbout} onLongPress={() => engine.toggleBeat()}
            testID="eigengrau-mark" label="eigengrau: show the about text">
            <Text style={[st.markText, aboutN > 0 && st.markOn]}>eigengrau</Text>
          </Press>
        </View>
       </Hush>
      </Scaled>
      {/* Round 306: override: only the secret modes; tap override or anywhere outside the list to come back */}
      {override && <Scaled><OverrideScreen activeId={id} bottom={insets.bottom + 28} onSelect={pickSecret} onClose={() => setOverride(false)} /></Scaled>}
      <Lift ms={7000} delay={600} testID="welcome-fade" />
      {aboutFirst && <Scaled><Hush on={override}>{about}</Hush></Scaled>}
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
  mark: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, minHeight: 40, justifyContent: "center" },
  markBright: { backgroundColor: c.brightBg },
  markText: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 3.4, color: c.mark },
  markOn: { color: "rgba(235,225,255,0.95)", letterSpacing: 3.9 },
}));
