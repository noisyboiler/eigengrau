// The Stage: a mirror of /app/frontend/src/Stage.js for the iPhone.
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { engine } from "@/src/audio/engine";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS, fmtLeft, idx } from "@/src/data";
import { Visual, type VisualHandle } from "@/src/visual/Visual";
import { useAwake } from "@/src/hooks/useAwake";
import { useJourney } from "@/src/hooks/useJourney";
import { useMoon, useSunSync } from "@/src/hooks/useSky";
import { useSleepModeCountdown } from "@/src/hooks/useSleep";
import { useStored } from "@/src/hooks/useStored";
import { Scaled, useUiScale } from "@/src/hooks/useUiScale";
import { NhsLink, NightSide, WakeSide } from "@/src/components/Sides";
import { AboutLinks, AwakeCorner, RotateCorner, SleepCorner, SleepPanel } from "@/src/components/Controls";
import { AboutText, AlarmDim, JourneyEnd, KindLine, Lift, MoonVeil, PaintingName } from "@/src/components/Overlays";
import { LegalPanel } from "@/src/components/Panels";
import { ModeItem, Press } from "@/src/components/ui";
import { SideLinks, type Side } from "@/src/components/SideSwitch";
import { SkyArc } from "@/src/components/SkyArc";
import { TINGLE, Zoom } from "@/src/components/Tingle";
import { storage } from "@/src/utils/storage";
import { fonts, makeStyles } from "@/src/theme";

const AMBIENT = ["eigengrau", "dream", "afx", "parasomnia", "phosphenes", "sleepwalking", "milkyway"];
const soundFor = (id: string) => (AMBIENT.includes(id) ? "eigengrau" : id);

export default function Stage() {
  const st = useStyles();
  // iPad: controls are laid out in phone points and scaled up (phones: s = 1, unchanged)
  const ui = useUiScale();
  const safe = useSafeAreaInsets();
  const insets = { top: safe.top / ui.s, bottom: safe.bottom / ui.s };
  const visual = useRef<VisualHandle>(null);
  // Round 261: every arrival starts on Eigengrau with the sleepless options open, even in daylight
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
  const showAbout = () => { setAboutFirst(false); setAboutN(Date.now()); };
  const [wakeFade, setWakeFade] = useState(0);
  const [optsSide, setOptsSide] = useState<Side | null>("night");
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
  const here: Side = morningSide ? "morning" : "night";
  const opts = optsSide === here;
  // options close whenever the side changes by any other means (double-tap, sunrise or sunset)
  useEffect(() => { setOptsSide((o) => (o === here ? o : null)); }, [here]);
  const tapSide = (side: Side) => {
    if (side === here) { setOptsSide((o) => (o === side ? null : side)); return; }
    setOptsSide(side);
    goSide(side === "night" ? "eigengrau" : "morning");
  };

  // Round 231: "sleep" (Milky Way) and "awake" (rising music) are never on together; choosing one gently ends the other
  const leaveMilkyway = useCallback(() => setIndex((i) => (EFFECTS[i].id === "milkyway" ? idx("eigengrau") : i)), []);
  const [rotateMins, setRotateMins] = useStored<number>("eigengrau-rotate-mins", 2, (v) => [1, 2, 3, 5].includes(v));
  // Round 272: after You Made It, the whole app fades out (picture and sound); a tap brings it back
  const [journeyEnded, setJourneyEnded] = useState(false);
  const journey = useJourney({ effectId: id, setIndex, goSide, mins: rotateMins, onEnd: () => setJourneyEnded(true) });
  // "awake" (and its alarm) also brings up the morning side with the usual fade, leaving Milky Way behind
  const awakeOn = useRef(false);
  const toMorning = () => { journey.stop(); if (!morningSide) goSide("morning"); else leaveMilkyway(); };
  // the wake alarm also lifts "pause", so the music can rise
  const awake = useAwake(false, () => { setWait(false); setJourneyEnded(false); toMorning(); });
  awakeOn.current = awake.on;
  const awakeWaiting = useRef(false);
  awakeWaiting.current = awake.waiting;
  // Round 280: tell the visuals where the open mode list and the bottom buttons are, so the Sleepwalking doors fit the free space
  const rowRef = useRef<any>(null);
  const listRef = useRef<any>(null);
  const layoutT = useRef<any>(null);
  const sendLayout = () => {
    clearTimeout(layoutT.current);
    layoutT.current = setTimeout(() => {
      rowRef.current?.measureInWindow((_x: number, top: number) => {
        const done = (list: { l: number; t: number; r: number; b: number } | null) => visual.current?.send({ t: "layout", bottom: Math.round(top), list });
        if (!listRef.current) return done(null);
        listRef.current.measureInWindow((x: number, y: number, w: number, h: number) => done(w > 0 ? { l: Math.round(x), t: Math.round(y), r: Math.round(x + w), b: Math.round(Math.min(y + h, top)) } : null));
      });
    }, 120);
  };
  const liveRef = useRef({ id, wait, waiting: awake.waiting });
  liveRef.current = { id, wait, waiting: awake.waiting };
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
  useEffect(() => { sendLayout(); visual.current?.send({ t: "mode", id }); }, [id]);
  useEffect(() => { visual.current?.send({ t: "rave", on: raving }); }, [raving]);
  useEffect(() => { if (morningSide) engine.stopBeat(); }, [morningSide]);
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
    // Round 280: in Sleepwalking taps choose doors, so a quick second tap never switches sides
    if (id === "sleepwalking") return;
    const t = Date.now();
    if (t - lastTap.current < 350) { lastTap.current = 0; setOptsSide(null); goSide(morningSide ? "eigengrau" : "morning"); } else lastTap.current = t;
  };

  const showNight = opts && !morningSide;
  const showWake = opts && morningSide;
  // the list opening or closing (or a turn of the screen) moves the free space
  useEffect(() => { sendLayout(); }, [showNight, showWake, ui.w, ui.h]);
  const colW = Math.min(290, ui.w - 150);
  // Round 267: pause / rotate modes / full screen sit side by side just above the corners on every screen
  // (the longer labels leave no room between them); on phones the three words are a touch smaller to fit one line
  const narrow = ui.w < 480;
  // Round 267 addition: "pause music" is longer, so on phones the row scales with the screen width (19 at 390)
  const rowBig = narrow ? Math.min(22, Math.floor(ui.w / 20.5)) : 25;
  // Round 273: "rotate through modes" and "full screen mode" are longer still; on phones the row wraps onto two lines
  // (pause mode and rotate through modes, then full screen mode), so the mode lists end a line higher
  const colBottom = narrow ? 262 : 214;
  const colWidth = Math.min((ui.w - 36) / 2, colW * TINGLE);
  const pick = (i: number) => {
    journey.stop();
    // choosing "Eigengrau" also surfaces the about text, as tapping the eigengrau mark does;
    // Round 276: any other mode closes it, so small phones are never blocked
    if (EFFECTS[i].id === "eigengrau") showAbout(); else { setAboutFirst(false); setAboutN(0); }
    if (MORNING_MODES.includes(EFFECTS[i].id) !== morningSide) goSide(EFFECTS[i].id); else setIndex(i);
  };
  const revealAcid = () => { setAcidUnlocked(true); setRaving(true); };
  const col = (right: boolean) => [st.col, { top: insets.top + 92, bottom: insets.bottom + colBottom, width: colWidth }, right ? { right: 12 } : { left: 12 }];

  const about = (
    <AboutText n={aboutN} instant={aboutFirst} beside={showNight ? { left: 12 + colWidth + 14, top: insets.top + 96, small: ui.w < 480 } : undefined}>
      <AboutLinks onLegal={() => setLegalOpen(true)} />
    </AboutText>
  );
  return (
    <View style={[st.root, id === "hypnagogic" || id === "exploding" ? st.black : null]} onTouchStart={unlock} testID="visualiser-stage">
      <StatusBar hidden={full} style="light" />
      <Visual ref={visual} onMessage={(m) => {
        if (m.t === "painting") setPainting({ n: m.n, at: Date.now() });
        // Round 280: the figure's footsteps, only in Sleepwalking, never while paused, an alarm waits, or in the background
        if (m.t === "step" && liveRef.current.id === "sleepwalking" && !liveRef.current.wait && !liveRef.current.waiting) engine.step(m.peak ?? 0.05, m.freq ?? 450);
      }} />
      {/* Round 261: moon darkening for night modes, but not Eigengrau */}
      <MoonVeil opacity={!morningSide && id !== "eigengrau" ? 0.45 * (1 - moon.lit) : 0} />
      {wakeFade > 0 && <Lift key={wakeFade} ms={7000} color="#050508" testID="morning-fade" />}
      <AlarmDim on={awake.waiting} />
      {/* Round 280: in Sleepwalking a tap points at a door, handed to the website's own doors game */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onBackTap}
        onPressIn={(e) => { if (id === "sleepwalking") visual.current?.send({ t: "point", x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }); }} testID="stage-tap-layer" accessibilityLabel="double-tap to switch between night and morning" />
      {id === "madeit" && <Scaled><KindLine hidden={aboutN > 0} editable={opts} /></Scaled>}

      <Scaled>
        {showNight && (
          <ScrollView style={col(false)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="night-column">
            <Pressable ref={listRef} onLayout={sendLayout} onPress={onBackTap} testID="night-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <NightSide heading={false} bright={bright} activeId={id} showAcid={acidUnlocked} onSelect={pick} onRevealAcid={revealAcid}
                  nowSleep={nowSleep} sleepMins={sleepMins} setSleepMins={setSleepMins} sleepLeft={sleepMode.left} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}
        {showWake && (
          <ScrollView style={col(true)} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="wake-column">
            <Pressable ref={listRef} onLayout={sendLayout} onPress={onBackTap} testID="wake-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={colWidth}>
                <WakeSide heading={false} activeId={id} onSelect={pick} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}

        {/* Round 260: the real sun or moon on a faint arc between the two MODES links */}
        {/* Round 283: the longer "sleep modes" / "awake modes" labels (~107 wide) keep the arc's ends clear beside them */}
        <SkyArc moon={moon} width={ui.w - 280} top={insets.top + 40} bright={bright} />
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
        <View style={[st.bl, bright && st.brightBox, { bottom: insets.bottom + 54 }]}>
          {/* Round 272: "sleep countdown" with its countdown length; a second tap turns it off, and the button keeps its size */}
          <SleepCorner on={nowSleep} mins={sleepMins} setMins={setSleepMins}
            onPress={() => { awake.stop(); journey.stop(); setAboutN(0); if (nowSleep) leaveMilkyway(); else if (morningSide) goSide("milkyway"); else setIndex(idx("milkyway")); }} />
        </View>
        <View style={[st.br, bright && st.brightBox, { bottom: insets.bottom + 40 }]}>
          <AwakeCorner awake={awake} />
        </View>
        <SideLinks open={opts ? here : null} bright={bright} top={insets.top + 54} onTap={tapSide} onLongSleepless={revealAcid} />
        <View style={[st.row, { bottom: insets.bottom + 138 }]} pointerEvents="box-none">
          <View ref={rowRef} onLayout={sendLayout} style={[st.rowInner, narrow && { flexWrap: "wrap", justifyContent: "center", maxWidth: ui.w - 12 }, bright && st.brightBox]}>
          <ModeItem label="paused mode" active={wait} big={rowBig} color="#c2510f" glow testID="wait-button"
            a11y="paused mode: silence all sound. tap again to bring it back." onPress={() => setWait((w) => !w)} />
          {/* Round 263: a slow journey through every mode, from sleep to You Made It, about 2 minutes each */}
          <RotateCorner big={rowBig} on={journey.on} mins={rotateMins} setMins={setRotateMins} onPress={() => { if (!journey.on) { awake.stop(); setJourneyEnded(false); } journey.toggle(); }} />
          {/* Round 266/273: "keep" now reads "full screen mode"; same place, glow and keep-awake */}
          <ModeItem label="full screen mode" active={full} big={rowBig} color="#c2510f" beat testID="keep-button"
            a11y="full screen mode: fill the whole screen. tap again to return." onPress={() => setFull((f) => !f)} />
          </View>
        </View>
        <View style={[st.markWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
          <Press style={[st.mark, bright ? st.markBright : null]} onPress={showAbout} onLongPress={() => !morningSide && engine.toggleBeat()}
            testID="eigengrau-mark" label="eigengrau: show the about text">
            <Text style={[st.markText, aboutN > 0 && st.markOn]}>eigengrau</Text>
          </Press>
        </View>
      </Scaled>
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
  mark: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, minHeight: 40, justifyContent: "center" },
  markBright: { backgroundColor: c.brightBg },
  markText: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 3.4, color: c.mark },
  markOn: { color: "rgba(235,225,255,0.95)", letterSpacing: 3.9 },
}));
