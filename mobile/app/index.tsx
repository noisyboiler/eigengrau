// The Stage: a mirror of /app/frontend/src/Stage.js for the iPhone.
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { engine } from "@/src/audio/engine";
import { ACID_MODES, EFFECTS, MORNING_MODES, fmtLeft, idx } from "@/src/data";
import { api } from "@/src/api";
import { Visual, type VisualHandle } from "@/src/visual/Visual";
import { useAuth } from "@/src/hooks/useAuth";
import { useAwake } from "@/src/hooks/useAwake";
import { useGuide, useRotate } from "@/src/hooks/useCycles";
import { useMoonSync, useSunSync } from "@/src/hooks/useSky";
import { useDripSettings } from "@/src/hooks/useAccount";
import { useSleepFade, useSleepModeCountdown } from "@/src/hooks/useSleep";
import { useStored } from "@/src/hooks/useStored";
import { useDrift } from "@/src/hooks/useDrift";
import { Scaled, useUiScale } from "@/src/hooks/useUiScale";
import { saveDream } from "@/src/dreamJournal";
import { NightSide, WakeSide } from "@/src/components/Sides";
import { AwakeCorner, DawnNote, GuideStatus, SleepPanel } from "@/src/components/Controls";
import { AboutText, KindLine, Lift, MoonVeil, NotesDrift, ScreenOff, SleepNight } from "@/src/components/Overlays";
import { NotesPanel } from "@/src/components/NotesPanel";
import { DripPanel, GuideIntro, LegalPanel } from "@/src/components/Panels";
import { ModeItem, Pill, Press } from "@/src/components/ui";
import { SideLinks, type Side } from "@/src/components/SideSwitch";
import { SpangleButton, TINGLE, TingleButton, Zoom } from "@/src/components/Tingle";
import { fonts, makeStyles } from "@/src/theme";

const NS_MAX = 8;
const ND = Platform.OS !== "web";
const AMBIENT = ["eigengrau", "dream", "afx", "parasomnia", "phosphenes", "sleepwalking", "milkyway"];
// while asleep these modes drop their loud surprises (the website's !sleep checks)
const ASLEEP: Record<string, string | null> = { pruritus: "eigengrau", apnoea: "eigengrau", rbd: "eigengrau", eyelid: "eigengrau", exploding: "eigengrau", hypnagogic: null };
const soundFor = (id: string, sleep: boolean, done: boolean) => {
  if (done) return null;
  if (sleep && id in ASLEEP) return ASLEEP[id];
  return AMBIENT.includes(id) ? "eigengrau" : id;
};

export default function Stage() {
  const st = useStyles();
  // iPad: controls are laid out in phone points and scaled up (phones: s = 1, unchanged)
  const ui = useUiScale();
  const safe = useSafeAreaInsets();
  const insets = { top: safe.top / ui.s, bottom: safe.bottom / ui.s };
  const visual = useRef<VisualHandle>(null);
  const [index, setIndex] = useState(() => idx("eigengrau"));
  const id = EFFECTS[index].id;
  const [idle, setIdle] = useState(false);
  const [hum, setHum] = useState(true);
  const [acidOn, setAcidOn] = useState(false);
  const [acidUnlocked, setAcidUnlocked] = useState(false);
  const [raving, setRaving] = useState(false);
  const [sleepOn, setSleepOn] = useState(false);
  const [sleepMins, setSleepMins] = useStored<number>("sleep-site-fade-mins", 60, (v) => v >= 5 && v <= 180);
  const [sleepLeft, setSleepLeft] = useState(0);
  const [dreamAfter, setDreamAfter] = useState(false);
  const [nsClicks, setNsClicks] = useState(0);
  const [drift, setDrift] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [dripOpen, setDripOpen] = useState(false);
  const [dripOn, setDripOn] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [screenOff, setScreenOff] = useState(false);
  const [full, setFull] = useState(false);
  const [aboutN, setAboutN] = useState(0);
  const [wakeFade, setWakeFade] = useState(0);
  const [dreamKept, setDreamKept] = useState(false);
  const [tingle, setTingle] = useState(false);
  // Round 237 correction: tapping a side link shows that side's options; tap again to hide
  const [optsSide, setOptsSide] = useState<Side | null>(null);
  const [notes, setNotes] = useState<{ id: string; text: string }[]>([]);
  const fresh = useRef<{ id: string; text: string }[]>([]).current;

  const sleep = sleepOn && id !== "parasomnia";
  const morningSide = MORNING_MODES.includes(id);
  const nowSleep = id === "milkyway";
  const never = id === "parasomnia";
  const sleepMode = useSleepModeCountdown(nowSleep, sleepMins);
  const silent = morningSide || id === "paralysis" || id === "hypnagogic" || id === "exploding" || sleepMode.done;
  const bright = morningSide || id === "phosphenes";
  const modalOpen = notesOpen || dripOpen || guideOpen || legalOpen;
  const goSide = useCallback((to: string) => { setIndex(idx(to)); setWakeFade(Date.now()); }, []);
  const here: Side = morningSide ? "morning" : "night";
  const opts = optsSide === here;
  const anyOpen = tingle || opts;
  // options close whenever the side changes by any other means (double-tap, sun sync, guided night)
  useEffect(() => { setOptsSide((o) => (o === here ? o : null)); }, [here]);
  const tapSide = (side: Side) => {
    setTingle(false);
    if (side === here) { setOptsSide((o) => (o === side ? null : side)); return; }
    setOptsSide(side);
    goSide(side === "night" ? "eigengrau" : "morning");
  };

  const auth = useAuth();
  const drip = useDripSettings(auth.user);
  // Round 231: "sleep" (Milky Way) and "wake" (rising music) are never on together; choosing one gently ends the other
  const leaveMilkyway = useCallback(() => setIndex((i) => (EFFECTS[i].id === "milkyway" ? idx("eigengrau") : i)), []);
  const awake = useAwake(sleep, () => { setSleepOn(false); leaveMilkyway(); });
  const rotate = useRotate({ index, setIndex, acid: acidUnlocked, sleep, modalOpen });
  const morningRotate = useRotate({ index, setIndex, morning: true, modalOpen });
  const sync = useSunSync({ morningSide, goSide });
  const moon = useMoonSync();
  const guide = useGuide({ goSide, effectId: id, rotate });
  const fade = useSleepFade({
    active: sleep, mins: sleepMins, endsAt: nowSleep ? sleepMode.endsAt : undefined, onTick: setSleepLeft,
    onDone: () => { if (!nowSleep && !morningSide) { setIndex(idx("dreaming")); setDreamAfter(true); } },
  });

  // sound: native players for the mode, hum, 303, drip; started at once on the phone, on the first tap on the web
  useEffect(() => { if (Platform.OS !== "web") engine.start(); }, []);
  useEffect(() => { engine.setMode(soundFor(id, sleep, sleepMode.done)); }, [id, sleep, sleepMode.done]);
  useEffect(() => { engine.setLayer("hum", hum && !silent); }, [hum, silent]);
  useEffect(() => { engine.setLayer("acid", acidOn && !silent); }, [acidOn, silent]);
  useEffect(() => { engine.trim = 1 - 0.08 * nsClicks; }, [nsClicks]);
  const dripRef = useRef(drip.s);
  dripRef.current = drip.s;
  useEffect(() => {
    if (!dripOn || !auth.user) return;
    engine.startDrip(() => dripRef.current, () => setDripOn(false));
    return () => engine.stopDrip();
  }, [dripOn, auth.user, drip.s.fade_after]);
  useEffect(() => {
    engine.onEvent = (e) => visual.current?.send({ t: e.k === "jolt" ? "jolt" : "flash", strong: !!e.strong });
    return () => { engine.onEvent = null; };
  }, []);

  // visuals follow the mode, sleep, the rave and the moon
  useEffect(() => { visual.current?.send({ t: "mode", id }); }, [id]);
  useEffect(() => { visual.current?.send({ t: "sleep", on: sleep }); }, [sleep]);
  useEffect(() => { visual.current?.send({ t: "rave", on: raving }); }, [raving]);
  useEffect(() => { visual.current?.send({ t: "moon", show: moon.on && id === "eigengrau", age: moon.phase.age, lit: moon.phase.lit }); }, [moon.on, id, moon.phase]);
  useEffect(() => { visual.current?.send({ t: "pause", on: screenOff }); }, [screenOff]);

  // Stage.js rules
  useEffect(() => { if (!sleepOn) setDreamAfter(false); }, [sleepOn]);
  const wasAsleep = useRef(false);
  useEffect(() => {
    if (wasAsleep.current && !sleepOn && id !== "parasomnia") { visual.current?.send({ t: "dawn" }); engine.playOnce("dawn"); }
    wasAsleep.current = sleepOn;
  }, [sleepOn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (never) setSleepOn(false); }, [never]);
  useEffect(() => { setDrift(false); if (morningSide) engine.stopBeat(); }, [morningSide]);
  useEffect(() => { if (!acidUnlocked && ACID_MODES.includes(id)) setIndex(0); }, [acidUnlocked, id]);
  useEffect(() => { if (sleep) { setAcidOn(false); setAcidUnlocked(false); setRaving(false); } }, [sleep]);
  useEffect(() => { if (!raving) return; const t = setTimeout(() => setRaving(false), 8000); return () => clearTimeout(t); }, [raving]);

  // night notes drift through Eigengrau only
  const showNotes = id === "eigengrau" && !morningSide && !sleep;
  useEffect(() => {
    if (!showNotes) return;
    const load = () => api("/notes").then((r) => (r.ok ? r.json() : [])).then(setNotes).catch(() => {});
    load();
    const t = setInterval(load, 5 * 60000);
    return () => clearInterval(t);
  }, [showNotes]);

  // controls fade after 3 s without a touch; any touch brings them back
  const idleTimer = useRef<any>(null);
  const op = useRef(new Animated.Value(1)).current;
  const wake = useCallback(() => {
    if (Platform.OS === "web") engine.unlock();
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 3000);
  }, []);
  useEffect(() => { wake(); if (Platform.OS === "web") { window.addEventListener("pointerdown", wake, true); return () => window.removeEventListener("pointerdown", wake, true); } }, [wake]);
  useEffect(() => { Animated.timing(op, { toValue: idle && !modalOpen && !anyOpen ? 0 : 1, duration: 800, useNativeDriver: ND }).start(); }, [idle, modalOpen, anyOpen, op]);
  const hidden = idle && !modalOpen && !anyOpen;
  const showNight = tingle || (opts && !morningSide);
  const showWake = tingle || (opts && morningSide);

  // Round 217: a double-tap anywhere (not on a control) switches gently between night and morning
  const lastTap = useRef(0);
  const onBackTap = () => {
    const t = Date.now();
    if (t - lastTap.current < 350) { lastTap.current = 0; setOptsSide(null); goSide(morningSide ? "eigengrau" : "morning"); } else lastTap.current = t;
  };

  const sleepDrift = useDrift(drift && !sleep, 0, { w: 110, h: 48 });
  const wakeDrift = useDrift(drift && !sleep, 1, { w: 150, h: 70 });
  const colW = Math.min(290, ui.w - 150);
  const sideW = ui.wide ? colW * 2 + 16 : colW;
  // Round 239: on phones the tingle / spangle row sits just above the sleep and wake corners
  const narrowRow = ui.w < 480;
  const rowBottom = narrowRow ? 114 : 56;
  const colBottom = narrowRow ? 154 : 118;
  const tingleW = Math.min((ui.w - 36) / 2, sideW * TINGLE);
  // in tingle, a mode from the other side's list gently switches sides
  const pick = (i: number) => (MORNING_MODES.includes(EFFECTS[i].id) !== morningSide ? goSide(EFFECTS[i].id) : setIndex(i));
  const onSnap = async (m: any) => { if (m.t === "snap" && (await saveDream(m.data))) { setDreamKept(true); setTimeout(() => setDreamKept(false), 2500); } };

  return (
    <View style={[st.root, id === "hypnagogic" || id === "exploding" ? st.black : null]} onTouchStart={wake} testID="visualiser-stage">
      <StatusBar hidden={full} style="light" />
      <Visual ref={visual} onMessage={onSnap} />
      <MoonVeil opacity={moon.on && !morningSide ? 0.45 * (1 - moon.phase.lit) : 0} />
      {showNotes && <NotesDrift notes={notes} fresh={fresh} />}
      {wakeFade > 0 && <Lift key={wakeFade} ms={7000} color="#050508" testID="morning-fade" />}
      <Pressable style={StyleSheet.absoluteFill} onPress={onBackTap} testID="stage-tap-layer" accessibilityLabel="double-tap to switch between night and morning" />
      {id === "madeit" && <Scaled><KindLine hidden={aboutN > 0} editable={tingle} /></Scaled>}

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: op }]} pointerEvents={hidden ? "none" : "box-none"} testID="controls">
        <Scaled>
        {/* Round 235: a minimal facade; with tingle closed only the side switch, tingle and the eigengrau mark show */}
        {tingle && (
        <View style={[st.top, { top: insets.top + 6 }]} pointerEvents="box-none">
          <Pill label={full ? "exit full screen" : "full screen"} icon={full ? "minimize" : "maximize"} onPress={() => setFull((f) => !f)} testID="fullscreen-top-button" active={full} />
        </View>
        )}
        {/* Round 232: tingle shows both sides at once at 78%; otherwise only the current side, as before */}
        {showNight && (
          <ScrollView style={[st.col, { top: insets.top + 92, bottom: insets.bottom + colBottom, left: 12, width: tingleW }]} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="night-column">
            <Pressable onPress={onBackTap} testID="night-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={tingleW}>
              <NightSide heading={tingle} foot={tingle && !morningSide} wide={ui.wide} colW={colW} bright={bright} activeId={id} showAcid={acidUnlocked} onSelect={pick} onRevealAcid={() => { if (!sleep) { setAcidUnlocked(true); setRaving(true); } }}
                guide={guide} onGuide={() => setGuideOpen(true)} showSleepPanel={sleep || nowSleep} sleep={sleep} nowSleep={nowSleep} sleepMins={sleepMins} setSleepMins={setSleepMins}
                sleepLeft={nowSleep ? sleepMode.left : sleepLeft} toggleSleep={() => setSleepOn((s) => !s)} never={never} rotate={rotate} hum={hum} silent={silent} toggleHum={() => setHum((h) => !h)}
                moon={moon} drift={drift} toggleDrift={() => setDrift((d) => !d)} dripOn={dripOn && !!auth.user} openDrip={() => setDripOpen(true)} openNotes={() => setNotesOpen(true)}
                screenOff={() => setScreenOff(true)} awake={awake} keepDream={() => visual.current?.send({ t: "snap" })} dreamKept={dreamKept} acidOn={acidOn} toggleAcid={() => setAcidOn((a) => !a)} onLegal={() => setLegalOpen(true)} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}
        {showWake && (
          <ScrollView style={[st.col, { top: insets.top + 92, bottom: insets.bottom + colBottom, right: 12, width: tingleW }]} contentContainerStyle={st.colInner} showsVerticalScrollIndicator={false} testID="wake-column">
            <Pressable onPress={onBackTap} testID="wake-side-tap-area" accessible={false}>
              <Zoom k={TINGLE} width={tingleW}>
                {tingle && !morningSide && <View style={st.dawnIn}><DawnNote on={sync.on} zone={sync.zone} /></View>}
                <WakeSide heading={tingle} foot={tingle && morningSide} wide={ui.wide} colW={colW} activeId={id} onSelect={pick} rotate={morningRotate} sync={sync} onLegal={() => setLegalOpen(true)} />
              </Zoom>
            </Pressable>
          </ScrollView>
        )}
        </Scaled>
      </Animated.View>

      {sleep && <SleepNight op={fade.op} night={fade.night} dreamAfter={dreamAfter} onWake={() => setSleepOn(false)} />}
      <Scaled>
      <AboutText n={aboutN} />
      {/* running statuses stay readable and never fade (outside the fading controls) */}
      {!showNight && (guide.active || sleep || nowSleep || awake.on) && (
        <View style={[st.status, bright && st.statusBright, { top: insets.top + 96, width: Math.min(260, ui.w - 180) }]} pointerEvents="box-none" testID="status-stack">
          <GuideStatus step={guide.step} onEnd={guide.end} />
          {(sleep || nowSleep) && <SleepPanel sleep={sleep} live={nowSleep} mins={sleepMins} setMins={setSleepMins} leftMs={nowSleep ? sleepMode.left : sleepLeft} onToggle={() => setSleepOn((v) => !v)} />}
          {awake.on && <Text style={st.rising} testID="awake-status">rising · {fmtLeft(awake.left)}</Text>}
        </View>
      )}
      {/* Round 239: sleep and wake back in the corners on both sides, never fading, like the mode links */}
      <Animated.View style={[st.bl, bright && st.brightBox, { bottom: insets.bottom + 46, transform: sleepDrift.getTranslateTransform() }]}>
        <ModeItem label="sleep" active={nowSleep} big={25 * (1 + 0.08 * nsClicks)} color="#c2510f" testID="mode-list-item-milkyway"
          onPress={() => { awake.stop(); if (morningSide) goSide("milkyway"); else setIndex(idx("milkyway")); setNsClicks((c) => Math.min(NS_MAX, c + 1)); }} />
      </Animated.View>
      <Animated.View style={[st.br, bright && st.brightBox, { bottom: insets.bottom + 40, transform: wakeDrift.getTranslateTransform() }]}>
        <AwakeCorner awake={awake} disabled={sleep} onToggle={() => { if (!awake.on) leaveMilkyway(); awake.toggle(); }} />
      </Animated.View>
      <View style={[st.tingleWrap, { bottom: insets.bottom + rowBottom }]} pointerEvents="box-none">
        <TingleButton on={tingle} onPress={() => setTingle((t) => !t)} />
        <SpangleButton on={id === "eyelid"} onPress={() => (morningSide ? goSide("eyelid") : setIndex(idx("eyelid")))} />
      </View>
      <SideLinks open={opts ? here : null} bright={bright} top={insets.top + 54} onTap={tapSide} />
      <View style={[st.markWrap, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
        <Press style={[st.mark, MORNING_MODES.includes(id) || id === "phosphenes" ? st.markBright : null]} onPress={() => setAboutN(Date.now())} onLongPress={() => !morningSide && engine.toggleBeat()}
          testID="eigengrau-mark" label="eigengrau: show the about text">
          <Text style={[st.markText, aboutN > 0 && st.markOn]}>eigengrau</Text>
        </Press>
      </View>
      </Scaled>
      <ScreenOff off={screenOff} onWake={() => setScreenOff(false)} />
      <Lift ms={7000} delay={600} testID="welcome-fade" />

      <NotesPanel open={notesOpen} onClose={() => setNotesOpen(false)} user={auth.user} onUser={auth.setUser} onSent={(n) => fresh.push(n)} />
      <DripPanel open={dripOpen} onClose={() => setDripOpen(false)} user={auth.user} onUser={auth.setUser} drip={drip} on={dripOn} setOn={setDripOn} />
      <GuideIntro open={guideOpen} onClose={() => setGuideOpen(false)} onStart={() => { setGuideOpen(false); guide.start(); }} />
      <LegalPanel open={legalOpen} onClose={() => setLegalOpen(false)} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface, overflow: "hidden" },
  black: { backgroundColor: c.black },
  top: { position: "absolute", left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 10 },
  col: { position: "absolute" },
  colInner: { paddingBottom: 12 },
  right: { position: "absolute", right: 12, alignItems: "flex-end", gap: 8 },
  status: { position: "absolute", left: 12, gap: 10, alignItems: "flex-start" },
  statusBright: { backgroundColor: c.brightBg, borderRadius: 14, padding: 10 },
  rising: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 0.6, color: c.wakeTimerBold, paddingVertical: 4 },
  tingleWrap: { position: "absolute", left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 8 },
  dawnIn: { alignItems: "flex-end", marginBottom: 8 },
  bl: { position: "absolute", left: 14 },
  br: { position: "absolute", right: 14 },
  brightBox: { backgroundColor: c.brightBg, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 6 },
  markWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  mark: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, minHeight: 40, justifyContent: "center" },
  markBright: { backgroundColor: c.brightBg },
  markText: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 3.4, color: c.mark },
  markOn: { color: "rgba(235,225,255,0.95)", letterSpacing: 3.9 },
}));
