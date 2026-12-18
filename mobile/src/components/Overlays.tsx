import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ABOUT, ABOUT_LINES, DEFAULT_LINE } from "@/src/data";
import { useStored } from "@/src/hooks/useStored";
import { colors, fonts, makeStyles } from "@/src/theme";
import { Press } from "./ui";
import { engine } from "@/src/audio/engine";
import { EYELID_NAMES } from "@/src/visual/visualHtml";

const ND = Platform.OS !== "web";
const fade = (v: Animated.Value, to: number, ms: number, delay = 0) =>
  Animated.timing(v, { toValue: to, duration: ms, delay, easing: Easing.inOut(Easing.ease), useNativeDriver: ND });

// a full-screen black that lifts once (welcome-fade 7 s, morning-fade 7 s)
export const Lift = ({ ms, delay = 0, color = "#000", testID }: { ms: number; delay?: number; color?: string; testID: string }) => {
  const o = useRef(new Animated.Value(1)).current;
  const [done, setDone] = useState(false);
  useEffect(() => { fade(o, 0, ms, delay).start(() => setDone(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return null;
  return <Animated.View pointerEvents="none" testID={testID} style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: o }]} />;
};

// SleepFade.js overlay: black deepens with the SLEEP timer; "goodnight" in the last 30 s; tap to wake once dark
export const SleepNight = ({ op, night, dreamAfter, onWake }: { op: number; night: number; dreamAfter: boolean; onWake: () => void }) => {
  const st = useStyles();
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => { (dreamAfter ? fade(o, 0.45, 25000) : Animated.timing(o, { toValue: op, duration: 500, useNativeDriver: ND })).start(); }, [op, dreamAfter, o]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, st.night, { opacity: o }]} pointerEvents={op > 0.6 ? "auto" : "none"} testID="sleep-fade-overlay">
      <Pressable style={st.center} onPress={() => op > 0.6 && onWake()} testID="sleep-fade-wake">
        <Text style={[st.goodnight, { opacity: night }]} testID="goodnight-message">goodnight</Text>
      </Pressable>
    </Animated.View>
  );
};

export const MoonVeil = ({ opacity }: { opacity: number }) => {
  const o = useRef(new Animated.Value(opacity)).current;
  useEffect(() => { fade(o, opacity, 6000).start(); }, [opacity, o]);
  return <Animated.View pointerEvents="none" testID="moon-veil" style={[StyleSheet.absoluteFill, { backgroundColor: colors.moonVeil, opacity: o }]} />;
};

// ScreenOff.js: completely black; sound and timers carry on; a tap brings it back
export const ScreenOff = ({ off, onWake }: { off: boolean; onWake: () => void }) => {
  const armed = useRef(0);
  useEffect(() => { if (off) armed.current = Date.now() + 400; }, [off]);
  if (!off) return null;
  return <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: "#000", zIndex: 999 }]} onPress={() => Date.now() > armed.current && onWake()} testID="screen-off-layer" accessibilityLabel="Screen off. Tap to bring it back." />;
};

// About.js: the about text surfaces for about 25 s
// beside: with the night list open, the text sits to the right of it instead of across the screen
// Round 250: as each Eyelid painting blends in, its name surfaces very faintly, then fades well before the next one
export const PaintingName = ({ p, top }: { p: { n: number; at: number } | null; top: number }) => {
  const st = useStyles();
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!p) return;
    const nd = Platform.OS !== "web";
    o.setValue(0);
    const a = Animated.sequence([
      Animated.timing(o, { toValue: 0.34, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: nd }),
      Animated.delay(2400),
      Animated.timing(o, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: nd }),
    ]);
    a.start();
    return () => a.stop();
  }, [p, o]);
  const name = p ? EYELID_NAMES[p.n - 1] : "";
  if (!name) return null;
  return (
    <Animated.View pointerEvents="none" style={[st.painting, { top, opacity: o }]} testID="painting-name">
      <Text style={st.paintingText} numberOfLines={1}>{name}</Text>
    </Animated.View>
  );
};

// Round 264: small quiet links (charity spotlight, legal & privacy) sit under the about text, tappable while it shows
// Round 269: `instant` (first open only) shows it at once, with no fade-in
// onSpot (Round 317): reports the centre of the about words, so "look away" (Round 331, was "you own your time") can appear where they were
export const AboutText = ({ n, beside, children, instant, onDone, onSpot }: { n: number; beside?: { left: number; top: number; small: boolean; right?: number }; children?: ReactNode; instant?: boolean; onDone?: () => void; onSpot?: (p: { x: number; y: number }) => void }) => {
  const st = useStyles();
  const box = useRef({ x: 0, y: 0 }), words = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const report = () => onSpot?.({ x: box.current.x + words.current.x + words.current.width / 2, y: box.current.y + words.current.y + words.current.height / 2 });
  const o = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(!!n && !!instant);
  useEffect(() => {
    if (!n) return;
    o.setValue(instant ? 1 : 0);
    setShown(true);
    // Round 288 (website Round 277): on screen for 13 s, then a gentle 2.5 s fade
    const a = Animated.sequence([fade(o, 1, instant ? 0 : 2500), Animated.delay(instant ? 13000 : 10500), fade(o, 0, 2500)]);
    a.start(({ finished }) => { if (finished) { setShown(false); onDone?.(); } });
    return () => a.stop();
  }, [n, o]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!n || !shown) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[st.about, beside && [st.aboutBeside, { left: beside.left, top: beside.top }, beside.right != null && { right: beside.right }], { opacity: o }]} testID="about-copy"
      onLayout={(e) => { box.current = e.nativeEvent.layout; report(); }}>
      <Text pointerEvents="none" style={[st.aboutText, beside && st.aboutTextBeside, beside?.small && st.aboutSmall]}
        accessibilityLabel={ABOUT} testID="about-words"
        onLayout={(e) => { words.current = e.nativeEvent.layout; report(); }}>{ABOUT_LINES.join("\n")}</Text>
      {children}
    </Animated.View>
  );
};

// Round 317 (website About.js YourTime, Round 316): as the about text goes, "look away" (Round 331, was "you own your time") fades in faintly where it was
// (2.5 s in, ~8 s, 2.5 s out; no flashing). It never sits over anything in `avoid`: if the spot is taken it tries lower down
// (24 pt steps), else it is skipped; if something opens over it later (a list), it goes
export type Box = { x: number; y: number; w: number; h: number };
const hits = (a: Box, list: Box[]) => list.some((o) => o.w > 0 && o.x < a.x + a.w + 8 && o.x + o.w > a.x - 8 && o.y < a.y + a.h + 8 && o.y + o.h > a.y - 8);
export const TimeLine = ({ at, avoid, width, floor, bright, onDone }: { at: { x: number; y: number }; avoid: Box[]; width: number; floor: number; bright: boolean; onDone: () => void }) => {
  const st = useStyles();
  const o = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [spot, setSpot] = useState<Box | null>(null);
  // place once, when its own size is known
  useEffect(() => {
    if (!size) return;
    const x = Math.max(8, Math.min(width - 8 - size.w, at.x - size.w / 2));
    for (let y = at.y - size.h / 2; y + size.h < floor; y += 24) {
      const b = { x, y, w: size.w, h: size.h };
      if (!hits(b, avoid)) { setSpot(b); return; }
    }
    onDone(); // no room: skipped
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!spot) return;
    const a = Animated.sequence([fade(o, 1, 2500), Animated.delay(8000), fade(o, 0, 2500)]);
    a.start(({ finished }) => { if (finished) onDone(); });
    return () => a.stop();
  }, [spot]); // eslint-disable-line react-hooks/exhaustive-deps
  // a list (or anything else) opening over it: it goes
  useEffect(() => { if (spot && hits(spot, avoid)) onDone(); }, [avoid]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.Text pointerEvents="none" numberOfLines={1} testID="your-time-line" accessibilityElementsHidden importantForAccessibility="no"
      onLayout={(e) => { if (!size) setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }); }}
      style={[st.yourTime, bright && st.yourTimeBright, spot ? { left: spot.x, top: spot.y } : { left: 0, top: -200 }, { opacity: spot ? o : 0 }]}>look away</Animated.Text>
  );
};

// NightNotes.js NotesDrift: approved notes drift slowly and faintly through Eigengrau, no flashing
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const DriftNote = ({ text, top, dir, dur, onEnd }: { text: string; top: number; dir: number; dur: number; onEnd: () => void }) => {
  const st = useStyles();
  const { width } = useWindowDimensions();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(p, { toValue: 1, duration: dur * 1000, easing: Easing.linear, useNativeDriver: ND }).start(onEnd); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const span = width * 0.3;
  return (
    <Animated.Text testID="night-note" numberOfLines={1} style={[st.note, { top: `${top}%` as any, opacity: p.interpolate({ inputRange: [0, 0.18, 0.82, 1], outputRange: [0, 0.55, 0.55, 0] }),
      transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [width * 0.1 + dir * span, width * 0.1 - dir * span] }) }] }]}>{text}</Animated.Text>
  );
};
export const NotesDrift = ({ notes, fresh }: { notes: { id: string; text: string }[]; fresh: { id: string; text: string }[] }) => {
  const [live, setLive] = useState<{ key: string; text: string; top: number; dir: number; dur: number }[]>([]);
  const i = useRef(0);
  useEffect(() => {
    if (!notes.length && !fresh.length) { setLive([]); return; }
    let t: any;
    const next = () => {
      const n = fresh.shift() || notes[i.current++ % Math.max(1, notes.length)];
      if (n) setLive((l) => l.some((x) => x.text === n.text) ? l : [...l.slice(-2), { key: `${n.id}-${Date.now()}`, text: n.text, top: rand(14, 72), dir: Math.random() < 0.5 ? 1 : -1, dur: rand(38, 52) }]);
      t = setTimeout(next, rand(13, 19) * 1000);
    };
    t = setTimeout(next, 3000);
    return () => clearTimeout(t);
  }, [notes, fresh]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="notes-drift">
      {live.map((n) => <DriftNote key={n.key} text={n.text} top={n.top} dir={n.dir} dur={n.dur} onEnd={() => setLive((l) => l.filter((x) => x.key !== n.key))} />)}
    </View>
  );
};

// KindLine.js: the You Made It line; visitors can write their own for next morning
export const KindLine = ({ hidden, editable = true }: { hidden: boolean; editable?: boolean }) => {
  const st = useStyles();
  const [mine, setMine] = useStored<string>("sleep-site-kind-line", "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => { fade(o, 1, 6000, 1500).start(); }, [o]);
  const save = (v: string) => { setMine(v.trim()); setEditing(false); };
  return (
    <View style={[st.kind, hidden && { opacity: 0 }]} pointerEvents={hidden ? "none" : "box-none"}>
      <Animated.Text style={[st.madeIt, { opacity: o }]} testID="made-it-line">{mine || DEFAULT_LINE}</Animated.Text>
      {!editable ? null : editing ? (
        <View style={st.kindForm} testID="kind-line-form">
          <TextInput style={st.input} autoFocus maxLength={140} value={draft} onChangeText={setDraft} placeholder="a kind line for next morning" placeholderTextColor="rgba(255,243,228,0.4)" testID="kind-line-input" onSubmitEditing={() => save(draft)} />
          <View style={st.kindActions}>
            <Press style={st.kindBtn} onPress={() => save(draft)} testID="kind-line-save"><Text style={st.kindBtnText}>keep it</Text></Press>
            {!!mine && <Press style={st.kindBtn} onPress={() => save("")} testID="kind-line-reset"><Text style={st.kindBtnText}>use the original</Text></Press>}
            <Press style={st.kindBtn} onPress={() => setEditing(false)} testID="kind-line-cancel"><Text style={st.kindBtnText}>cancel</Text></Press>
          </View>
        </View>
      ) : (
        <Press style={st.kindBtn} onPress={() => { setDraft(mine); setEditing(true); }} testID="kind-line-edit">
          <Feather name="edit-3" size={13} color={colors.inputText} />
          <Text style={st.kindBtnText}>{mine ? "change your line" : "write your own line for next morning"}</Text>
        </Press>
      )}
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  yourTime: { position: "absolute", fontFamily: fonts.sans, fontSize: 16, letterSpacing: 4.5, color: "rgba(255,255,255,0.3)",
    textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
  yourTimeBright: { color: "rgba(40,30,20,0.32)", textShadowRadius: 0 },
  night: { backgroundColor: "#000", zIndex: 9 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Journey.js .journey-goodnight: light, centred, soft half-transparent grey
  journeyWrap: { alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  journeyLine: { fontFamily: fonts.sans, fontWeight: "300", fontSize: 17, letterSpacing: 1, textAlign: "center", color: "rgba(214,212,226,0.5)" },
  journeyLineSmall: { fontSize: 15 },
  goodnight: { fontFamily: fonts.serif, fontSize: 44, color: c.goodnight, textShadowColor: "rgba(201,184,255,0.45)", textShadowRadius: 30 },
  about: { position: "absolute", left: 28, right: 28, top: "22%", alignItems: "center" },
  painting: { position: "absolute", left: 84, right: 84, alignItems: "center" },
  paintingText: { fontFamily: fonts.serifItalic, fontSize: 13, letterSpacing: 1.2, color: colors.pearl },
  aboutBeside: { right: 16, alignItems: "flex-start" },
  // Round 344: a touch smaller beside a list, so the longer second line ("and atmospheric …") stays one line on iPad
  aboutTextBeside: { textAlign: "left", fontSize: 17, lineHeight: 27 },
  aboutSmall: { fontSize: 15, lineHeight: 23 },
  aboutText: { fontFamily: fonts.sans, fontSize: 19, lineHeight: 30, textAlign: "center", color: "rgba(236,230,255,0.88)", textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 20 },
  note: { position: "absolute", left: 0, fontFamily: fonts.serif, fontSize: 17, color: c.note },
  kind: { position: "absolute", left: 24, right: 24, top: "30%", alignItems: "center", gap: 18 },
  madeIt: { fontFamily: fonts.sans, fontSize: 22, lineHeight: 31, textAlign: "center", color: c.madeIt, textShadowColor: "rgba(255,180,120,0.4)", textShadowRadius: 24 },
  kindForm: { alignSelf: "stretch", gap: 10 },
  input: { fontFamily: fonts.sans, fontSize: 15, color: c.inputText, backgroundColor: c.inputBg, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12 },
  kindActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  kindBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: "rgba(30,16,10,0.55)", borderWidth: 1, borderColor: c.inputBorder, minHeight: 38 },
  kindBtnText: { fontFamily: fonts.sans, fontSize: 12.5, color: c.inputText },
}));

// Round 271/272: the end of rotate modes: picture and sound fade out together over 12 s; a tap brings the app back
// (the sound comes back with the tap; a wake alarm instead lifts the veil and rises the music its own way)
export const JourneyEnd = ({ on, onDone }: { on: boolean; onDone: () => void }) => {
  const o = useRef(new Animated.Value(0)).current;
  // Round 276: one faint closing line, 4 s into the fade, easing in over 6 s; it leaves with the dark
  const line = useRef(new Animated.Value(0)).current;
  const st = useStyles();
  const narrow = useWindowDimensions().width <= 640;
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (on) {
      setShown(true); setArmed(false);
      const secs = ((globalThis as any).__journeyFadeSecs as number) || 12;
      engine.rampOut(0, secs);
      fade(o, 1, secs * 1000).start();
      line.setValue(0);
      Animated.sequence([Animated.delay(4000), Animated.timing(line, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.ease), useNativeDriver: ND })]).start();
      const t = setTimeout(() => setArmed(true), 1500);
      return () => clearTimeout(t);
    }
    if (!shown) return;
    fade(o, 0, 2000).start(({ finished }) => { if (finished) setShown(false); });
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#000", opacity: o }]} pointerEvents={on ? "auto" : "none"} testID="journey-end">
      <Pressable style={[StyleSheet.absoluteFill, st.journeyWrap]} onPress={() => { if (!armed) return; engine.rampOut(1, 2); onDone(); }} testID="journey-end-tap" accessibilityLabel="goodnight. tap to come back">
        <Animated.Text style={[st.journeyLine, narrow && st.journeyLineSmall, { opacity: line }]} testID="journey-goodnight" accessibilityLiveRegion="polite">goodnight</Animated.Text>
      </Pressable>
    </Animated.View>
  );
};

// Round 278/280 (website .alarm-dim): once an alarm is set, the picture fades to nothing over 8 s (controls stay) until it rises
export const AlarmDim = ({ on }: { on: boolean }) => {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(o, { toValue: on ? 1 : 0, duration: 8000, easing: Easing.inOut(Easing.ease), useNativeDriver: ND }).start(); }, [on, o]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000", opacity: o }]} testID="alarm-dim" />;
};
