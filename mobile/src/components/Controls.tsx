import { type ReactNode, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Linking, Platform, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { CHARITIES, CHARITY_LINES, GUIDE, fmtLeft, nameOf } from "@/src/data";
import { TZ_CITY, askMyLocation, onPlace, resetToTimezone, sunState, usingLocation } from "@/src/hooks/useSky";
import { storage } from "@/src/utils/storage";
import { fonts, makeStyles } from "@/src/theme";
import { ModeItem, P, Press, Range, Sheet } from "./ui";

// SleepFade.js SleepPanel: the SLEEP countdown; tap the time for its length and start / wake up
export const SleepPanel = ({ sleep, live, mins, setMins, leftMs, onToggle }: { sleep: boolean; live: boolean; mins: number; setMins: (v: number) => void; leftMs: number; onToggle: () => void }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View style={st.spn} testID="sleep-panel">
      <Text style={st.spnLabel}>{sleep ? "asleep in" : live ? "sound off in" : "sleep countdown"}</Text>
      <Press onPress={() => setOpen((o) => !o)} testID="sleep-countdown" label="sleep countdown">
        <Text style={[st.spnTime, sleep && st.spnTimeOn]}>{fmtLeft(sleep || live ? leftMs : mins * 60000)}</Text>
      </Press>
      {open && (
        <View style={st.spnControls}>
          <Text style={st.sub}>fade over <Text style={st.b} testID="sleep-length-value">{mins}</Text> min</Text>
          <Range testID="sleep-length-slider" value={mins} min={5} max={180} step={5} onChange={setMins} />
          <View style={st.scale}><Text style={st.sub}>5m</Text><Text style={st.sub}>3h</Text></View>
          <Press style={st.spnBtn} onPress={onToggle} testID="sleep-panel-toggle"><Text style={st.spnBtnText}>{sleep ? "wake up" : "start sleep"}</Text></Press>
        </View>
      )}
    </View>
  );
};

// slim: iPhone SE size, tighter gaps and a smaller number; the buttons stay 44 x 44
const Stepper = ({ label, onMinus, onPlus, testID, slim }: { label: string; onMinus: () => void; onPlus: () => void; testID: string; slim?: boolean }) => {
  const st = useStyles();
  return (
    <View style={[st.stepper, slim && st.stepperSlim]}>
      <Press style={st.stepBtn} onPress={onMinus} testID={`${testID}-minus`} label="earlier"><Text style={st.stepSign}>–</Text></Press>
      <Text style={[st.stepVal, slim && st.stepValSlim]} testID={testID}>{label}</Text>
      <Press style={st.stepBtn} onPress={onPlus} testID={`${testID}-plus`} label="later"><Text style={st.stepSign}>+</Text></Press>
    </View>
  );
};

type Awake = { on: boolean; mins: number; setMins: (v: number) => void; left: number; toggle: () => void; stop?: () => void; alarm: string; setAlarm: (v: string) => void };
const shift = (alarm: string, dm: number) => {
  const [h, m] = (alarm || "07:00").split(":").map(Number);
  const t = (((h * 60 + m + dm) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

// Round 267 addition: bottom-right "set alarm" opens the wake time setting (set or clear); the old tap-to-rise-now is gone
// Round 307: "alarm" -> "set morning alarm"; Round 308: -> "set a gentle wakeup alarm" (label, panel title and screen-reader text)
export const AwakeCorner = ({ awake, big = 25 }: { awake: Awake; big?: number }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View style={st.awake} testID="awake-corner">
      <ModeItem label="set a gentle wakeup alarm" active={awake.on || !!awake.alarm} onPress={() => setOpen(true)} testID="awake-button" big={big} color="#c2510f"
        a11y={awake.alarm ? `set a gentle wakeup alarm: set for ${awake.alarm}. tap to change or clear` : "set a gentle wakeup alarm: no alarm set. tap to set a wake time"} />
      <Press onPress={() => setOpen(true)} testID="awake-alarm-line" label={awake.alarm ? `alarm at ${awake.alarm}. tap to change or clear` : "alarm off. tap to set a wake time"}>
        <Text style={[st.awakeTimer, st.alarmLine]}>{awake.alarm ? <>alarm <Text style={st.awakeB} testID="awake-alarm-value">{awake.alarm}</Text></> : "alarm off"}</Text>
      </Press>
      <Press onPress={() => setOpen(true)} testID="awake-timer" label={`rise over ${awake.mins} minutes. tap to change`}>
        <Text style={[st.awakeTimer, st.alarmLine]}>{awake.on ? <>rising · <Text style={st.awakeB} testID="awake-countdown">{fmtLeft(awake.left)}</Text></>
          : <>rise over <Text style={st.awakeB} testID="awake-mins-value">{awake.mins}</Text> min</>}</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="set a gentle wakeup alarm" testID="awake-panel">
        <P>music rises over <Text style={st.b}>{awake.mins}</Text> min</P>
        <Range testID="awake-slider" value={awake.mins} min={1} max={60} step={1} onChange={awake.setMins} />
        <View style={st.scale}><Text style={st.sub}>1m</Text><Text style={st.sub}>60m</Text></View>
        <P>start rising at</P>
        <AlarmSetter awake={awake} prefix="awake-alarm" />
        {awake.on && awake.stop ? <Text style={st.clear} onPress={awake.stop} testID="awake-stop-rising">stop rising</Text> : null}
      </Sheet>
    </View>
  );
};

// Round 287 (website Rounds 284-285): one "options" link at the bottom centre opens a solid dark panel holding every
// bottom control. It glows faintly and slowly while a countdown or alarm is set (a 4 s swell each way, never a flash).
// Round 305/313: while secrets (Round 325, was activate secrets) is on it glows too, one slow breath every 5 s (steady with reduced motion)
export const OptionsLink = ({ open, glow, bright, onPress, override, small, tight }: { small?: boolean; tight?: boolean; open: boolean; glow: boolean; bright: boolean; onPress: () => void; override?: boolean }) => {
  const st = useStyles();
  const g = useRef(new Animated.Value(0)).current;
  const on = glow || !!override, half = override ? 2500 : 4000;
  useEffect(() => {
    if (!on) { Animated.timing(g, { toValue: 0, duration: 1500, useNativeDriver: false }).start(); return; }
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) => {
      if (!live) return;
      if (still) { g.setValue(0.8); return; }
      const swell = (to: number) => Animated.timing(g, { toValue: to, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: false });
      // chained (not Animated.loop, whose reset each round would drop the glow to nothing for a moment)
      const breathe = () => { if (!live) return; loop = Animated.sequence([swell(1), swell(0.25)]); loop.start(({ finished }) => { if (finished) breathe(); }); };
      breathe();
    });
    return () => { live = false; loop?.stop(); };
  }, [on, half, g]);
  const halo = { opacity: g.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }) };
  return (
    <Press onPress={onPress} style={[st.optLink, small && st.optLinkSmall, tight && st.optLinkTight]} testID="modal-options-link"
      label={open ? "options: hide the options" : `options: create a sleep countdown, pause effects and noise, mute, cycle through zones, full screen, set a gentle wakeup alarm, add sunset & sunrise to calendar, story book, secrets${glow ? ". a countdown or alarm is set" : ""}${override ? ". secrets is on" : ""}`}>
      <Animated.View pointerEvents="none" style={[st.optHalo, halo]} testID={on ? "modal-options-glow" : undefined} />
      <Text style={[st.optText, small && st.optTextSmall, tight && st.optTextTight, (open || on) && st.optTextOn, bright && st.optTextBright]}>options</Text>
    </Press>
  );
};
// Round 325: on a short (sideways) screen the panel scrolls within the space above the options link
export const OptionsPanel = ({ children, bottom, maxHeight }: { children: ReactNode; bottom: number; maxHeight: number }) => {
  const st = useStyles();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 350, easing: Easing.out(Easing.ease), useNativeDriver: Platform.OS !== "web" }).start(); }, [a]);
  return (
    <View style={[st.optWrap, { bottom }]} pointerEvents="box-none">
      <Animated.View style={[st.optPanel, { maxHeight, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]} testID="modal-options-panel">
        <ScrollView contentContainerStyle={st.optInner} showsVerticalScrollIndicator={false} bounces={false} testID="modal-options-scroll">{children}</ScrollView>
      </Animated.View>
    </View>
  );
};

// Round 288: "countdown" (was "sleep countdown"). Round 267/272, with a quiet line for the countdown length (5 min to 3 hours, default 60)
export const SleepCorner = ({ on, onPress, mins, setMins, big = 25 }: { on: boolean; onPress: () => void; mins: number; setMins: (m: number) => void; big?: number }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View style={st.sleepCorner} testID="sleep-corner">
      <ModeItem label="create a sleep countdown" active={on} big={big} color="#c2510f" testID="mode-list-item-milkyway"
        a11y={on ? "the sleep countdown is on. tap to turn it off" : "create a sleep countdown: the Milky Way sleep mode, then the sound fades to silence"} onPress={onPress} />
      <Press onPress={() => setOpen(true)} testID="sleep-mins-line" label={`countdown ${mins} minutes. tap to change`}>
        <Text style={st.awakeTimer}><Text style={st.awakeB} testID="sleep-mins-value">{fmtMins(mins)}</Text></Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="create a sleep countdown" testID="sleep-mins-panel">
        <P>the sound fades to silence after <Text style={st.b}>{fmtMins(mins)}</Text></P>
        <Range testID="sleep-mins-slider" value={mins} min={5} max={180} step={5} onChange={setMins} />
        <View style={st.scale}><Text style={st.sub}>5m</Text><Text style={st.sub}>3h</Text></View>
        <Text style={st.note}>tap create a sleep countdown to start: the Milky Way, then the sound fades to silence. tap it again to turn it off</Text>
      </Sheet>
    </View>
  );
};
const fmtMins = (m: number) => `${m} min`;

// Round 263/265: "rotate" between wait and keep, with a quiet "2 min each" line that chooses the pace
export const ROTATE_PACES = [1, 2, 3, 5];
export const RotateCorner = ({ on, onPress, mins, setMins, big = 25 }: { on: boolean; onPress: () => void; mins: number; setMins: (m: number) => void; big?: number }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View style={st.rotate} testID="rotate-corner">
      <ModeItem label="cycle through zones" active={on} big={big} color="#c2510f" glow testID="rotate-button"
        a11y={on ? "cycle through zones is on: drifting through every mode. tap to stop." : `cycle through zones: drift through every mode the sky is showing, one at a time, then fade out. ${mins} minutes each.`} onPress={onPress} />
      <Press onPress={() => setOpen(true)} testID="rotate-pace" label={`cycle through zones pace: ${mins} minutes each mode. tap to change`}>
        <Text style={st.awakeTimer}><Text style={st.awakeB} testID="rotate-pace-value">{mins}</Text> min each</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="cycle through zones" testID="rotate-pace-panel">
        <P>each mode plays for</P>
        <View style={st.paces}>
          {ROTATE_PACES.map((m) => (
            <Press key={m} style={[st.pace, m === mins && st.paceOn]} onPress={() => { setMins(m); setOpen(false); }} testID={`rotate-pace-${m}`} label={`${m} minute${m > 1 ? "s" : ""} each`}>
              <Text style={[st.paceText, m === mins && st.paceTextOn]}>{m} min</Text>
            </Press>
          ))}
        </View>
        <Text style={st.note}>a change during the journey starts with the next mode</Text>
      </Sheet>
    </View>
  );
};

// the "start rising at" clock time; the morning wake panel and the night-side chip set the same alarm
const AlarmSetter = ({ awake, prefix }: { awake: Awake; prefix: string }) => {
  const st = useStyles();
  const slim = useWindowDimensions().width < 360;
  return (
    <>
      <View style={[st.alarmRow, slim && st.alarmRowSlim]} testID={`${prefix}-row`}>
        <Stepper slim={slim} label={awake.alarm ? awake.alarm.slice(0, 2) : "--"} onMinus={() => awake.setAlarm(shift(awake.alarm, -60))} onPlus={() => awake.setAlarm(shift(awake.alarm, 60))} testID={`${prefix}-hour`} />
        <Text style={[st.colon, slim && st.colonSlim]}>:</Text>
        <Stepper slim={slim} label={awake.alarm ? awake.alarm.slice(3) : "--"} onMinus={() => awake.setAlarm(shift(awake.alarm, -5))} onPlus={() => awake.setAlarm(shift(awake.alarm, 5))} testID={`${prefix}-minute`} />
      </View>
      {awake.alarm ? <Text style={st.clear} onPress={() => awake.setAlarm("")} testID={`${prefix}-clear`}>no alarm</Text> : null}
      <Text style={st.note}>{awake.alarm ? "at this time the music starts very quietly, rises over the rise time and the morning side appears. leave eigengrau open and playing (the phone can be locked)" : "set a time for a soft morning alarm"}</Text>
    </>
  );
};

// Round 229: set the wake alarm on the night side, before sleeping
export const AlarmChip = ({ awake }: { awake: Awake }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Press style={[st.alarmChip, !!awake.alarm && st.alarmChipOn]} onPress={() => setOpen(true)} testID="night-alarm" label="wake rising at">
        <Text style={st.alarmChipLabel}>wake rising at</Text>
        <Text style={st.alarmChipTime} testID="night-alarm-value">{awake.alarm || "--:--"}</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="wake alarm" testID="night-alarm-panel">
        <P>start rising at</P>
        <AlarmSetter awake={awake} prefix="night-alarm" />
      </Sheet>
    </>
  );
};

// Round 305 (website SunPlace.js): a small line at the foot of the options panel says how the sundial is placed
export const SunPlace = () => {
  const st = useStyles();
  const [exactNow, setExact] = useState(usingLocation);
  useEffect(() => onPlace(() => setExact(usingLocation())), []);
  return (
    <View style={st.place} testID="sun-place">
      <Text style={st.placeText} testID="sun-place-status">sundial: {exactNow ? "your location" : `your timezone (${TZ_CITY})`}</Text>
      {exactNow
        ? <Press onPress={resetToTimezone} testID="reset-timezone-button" label="reset to timezone: stop using your exact location and place the sun and moon by your timezone"><Text style={st.placeBtn}>reset to timezone</Text></Press>
        : <Press onPress={askMyLocation} testID="use-location-button" label="use my location: ask for your location to place the sun and moon"><Text style={st.placeBtn}>use my location</Text></Press>}
    </View>
  );
};

// sunSync.js: sun sync with its place picker
// sunSync.js DawnNote: "sunrise in 2h 14m" on the sleepless side, only while it is night (by day the sun is on the sky arc)
export const DawnNote = () => {
  const st = useStyles();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(id); }, []);
  const s = sunState(now);
  if (!s.nextRise || s.day) return null;
  const mins = Math.max(1, Math.round((s.nextRise - now) / 60000));
  return <Text style={st.dawn} testID="dawn-countdown">sunrise in {Math.floor(mins / 60)}h {mins % 60}m</Text>;
};

export const GuideStatus = ({ step, onEnd }: { step: number; onEnd: () => void }) => {
  const st = useStyles();
  if (step < 0) return null;
  return (
    <View style={st.guide} testID="guide-status">
      <Text style={st.guideText}>guided night · {step + 1} of {GUIDE.length} · {nameOf(GUIDE[step].id)}</Text>
      <Text style={st.guideEnd} onPress={onEnd} testID="guide-end-button">end</Text>
    </View>
  );
};

// one charity per visit (a visit count kept on the phone)
let spot: [string, string, string] = CHARITIES[0];
const spotReady = storage.getItem("eigengrau-charity-visit", 0).then((n) => {
  const v = (Number(n) || 0) + 1;
  storage.setItem("eigengrau-charity-visit", v);
  spot = CHARITIES[v % CHARITIES.length];
  return spot;
});
// Round 340/343 (website charity-foot + legal-foot): nothing legal or charity sits under the about text any more. The charity
// line is small and faint in the footer's left corner (one line, cut short to stay clear of the eigengrau mark; screen
// readers get it whole) and "notices" (was "legal & privacy") in the right corner, always reachable
// Round 351 (website): "options" (the options slot) sits in the bottom-right corner, just left of "notices", on the same line
// Round 352 (website CharityFooter useCharityCycle): the charity line starts hidden; about 3 s after the about text has gone it
// fades in (6 s), stays ~20 s, fades out (6 s), rests ~40 s hidden, then returns with the next charity. Reduced motion: 1.5 s fades.
// Screen readers can always read it; while hidden its link takes no taps. globalThis.__charityScale speeds it up for checks.
const FADE = 6000, SHOWN = 20000, HIDDEN = 40000, FIRST_DELAY = 3000;
const useCharityCycle = (aboutOn: boolean) => {
  const [i, setI] = useState(-1);
  const [shown, setShown] = useState(false);
  const op = useRef(new Animated.Value(0)).current;
  const still = useRef(false);
  const started = useRef(false);
  const tRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(tRef.current), []);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then((v) => { still.current = v; }).catch(() => {}); }, []);
  useEffect(() => { spotReady.then((s) => setI((v) => (v < 0 ? CHARITIES.indexOf(s) : v))); }, []);
  useEffect(() => {
    if (aboutOn || started.current) return;
    const k = () => (globalThis as any).__charityScale || 1;
    const fade = (to: number) => Animated.timing(op, { toValue: to, duration: (still.current ? 1500 : FADE) * k(), easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== "web" }).start();
    const show = () => { setShown(true); fade(1); tRef.current = setTimeout(hide, (FADE + SHOWN) * k()); };
    const hide = () => { setShown(false); fade(0); tRef.current = setTimeout(next, (FADE + HIDDEN) * k()); };
    const next = () => { setI((v) => (Math.max(0, v) + 1) % CHARITIES.length); show(); };
    // waits until the about text has gone (a first-open about text cancels this before it fires)
    const first = setTimeout(() => { started.current = true; show(); }, FIRST_DELAY * k());
    return () => clearTimeout(first);
  }, [aboutOn, op]);
  return { i: Math.max(0, i), shown, op };
};

export const Footer = ({ onLegal, bottom, width, bright, options, tight, aboutOn }: { onLegal: () => void; bottom: number; width: number; bright: boolean; options: ReactNode; tight?: boolean; aboutOn: boolean }) => {
  const st = useStyles();
  const { i, shown, op } = useCharityCycle(aboutOn);
  const [name, href, id] = CHARITIES[i];
  return (
    <>
      <Animated.View style={[st.cfFoot, { bottom, width, opacity: op }]} pointerEvents={shown ? "box-none" : "none"} testID="charity-foot">
        <Text style={[st.cfFootText, bright && st.footBright]} numberOfLines={1} testID="charity-spotlight-line"
          accessibilityLabel={`${name} ${CHARITY_LINES[id]}`}>
          <Text style={[st.cfName, bright && st.footBright]} onPress={shown ? () => Linking.openURL(href) : undefined} testID={id} accessibilityRole="link" suppressHighlighting>{name}</Text>
          {` ${CHARITY_LINES[id]}`}
        </Text>
      </Animated.View>
      <View style={[st.legalFoot, { bottom }]} pointerEvents="box-none" testID="corner-links">
        {options}
        <Press onPress={onLegal} testID="legal-link" label="notices, with the privacy policy and support" style={[st.legalPress, tight && st.legalTight]}>
          <Text style={[st.legalText, bright && st.footBright]}>notices</Text>
        </Press>
      </View>
    </>
  );
};

const useStyles = makeStyles((c) => ({
  rotate: { alignItems: "center" },
  place: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: 12, marginTop: 2, alignSelf: "stretch" },
  placeText: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.1, color: "rgba(255,255,255,0.55)", textAlign: "center" },
  placeBtn: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.1, color: "rgba(255,255,255,0.85)", textDecorationLine: "underline", paddingVertical: 10, paddingHorizontal: 4 },
  optLink: { paddingVertical: 8, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", minHeight: 40 },
  optLinkSmall: { paddingHorizontal: 6 },
  optTextSmall: { fontSize: 9, letterSpacing: 1.8 },
  // under 360 wide (website Round 351 at <= 360px): tighter so the corner pair keeps clear of the centred mark
  optLinkTight: { paddingHorizontal: 4 },
  optTextTight: { letterSpacing: 1.2 },
  optHalo: { position: "absolute", left: 4, right: 4, top: 6, bottom: 6, borderRadius: 999, backgroundColor: "rgba(255,196,140,0.35)",
    shadowColor: "#ffc48c", shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  optText: { fontFamily: fonts.sans, fontSize: 11, fontWeight: "400", letterSpacing: 3.3, textTransform: "uppercase", color: "rgba(255,255,255,0.86)", textShadowColor: "rgba(0,0,0,0.7)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  optTextOn: { color: "#fff" },
  optTextBright: { color: "rgba(40,24,12,0.82)", textShadowColor: "rgba(255,240,220,0.4)" },
  // Round 351: the panel opens just above the bottom-right corner, where "options" now is
  optWrap: { position: "absolute", left: 10, right: 10, alignItems: "flex-end" },
  // Round 345: a more compact panel (smaller gaps and padding)
  optInner: { alignItems: "center", gap: 4 },
  optPanel: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, backgroundColor: "rgba(12,12,18,0.96)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", maxWidth: "94%" },
  sleepCorner: { alignItems: "center", gap: 2 },
  alarmLine: { paddingTop: 0 },
  paces: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginVertical: 8 },
  pace: { minWidth: 64, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: "rgba(201,184,255,0.3)", alignItems: "center", justifyContent: "center" },
  paceOn: { backgroundColor: "rgba(240,178,122,0.9)", borderColor: "rgba(240,178,122,0.9)" },
  paceText: { fontFamily: fonts.sans, fontSize: 14, color: c.pearl },
  paceTextOn: { color: "#1a0f08" },
  cfFoot: { position: "absolute", left: 10, minHeight: 36, justifyContent: "center" },
  cfFootText: { fontFamily: fonts.sans, fontStyle: "italic", fontSize: 10, letterSpacing: 0.3, color: "rgba(229,231,235,0.42)" },
  cfName: { fontStyle: "normal", color: "rgba(229,231,235,0.55)", textDecorationLine: "underline" },
  legalFoot: { position: "absolute", right: 6, flexDirection: "row", alignItems: "center" },
  legalTight: { paddingHorizontal: 4 },
  legalPress: { minHeight: 36, justifyContent: "center", paddingHorizontal: 6 },
  legalText: { fontFamily: fonts.sans, fontSize: 10, letterSpacing: 0.8, color: "rgba(229,231,235,0.45)" },
  footBright: { color: "rgba(40,24,12,0.55)" },
  spn: { gap: 4, alignSelf: "stretch" },
  spnLabel: { fontFamily: fonts.sans, fontSize: 10, letterSpacing: 3, textTransform: "uppercase", color: c.mist },
  spnTime: { fontFamily: fonts.sans, fontSize: 38, color: "rgba(244,239,255,0.55)", letterSpacing: -0.5, fontVariant: ["tabular-nums"] },
  spnTimeOn: { color: c.gold, textShadowColor: "rgba(255,231,163,0.45)", textShadowRadius: 18 },
  spnControls: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: "rgba(14,12,22,0.82)", borderWidth: 1, borderColor: "rgba(201,184,255,0.2)" },
  spnBtn: { alignSelf: "flex-start", paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: c.gold, minHeight: 38, justifyContent: "center" },
  spnBtnText: { fontFamily: fonts.sansBold, fontSize: 12, color: c.surface, letterSpacing: 0.5 },
  sub: { fontFamily: fonts.sans, fontSize: 11, color: c.mist },
  b: { fontFamily: fonts.sansHeavy, color: c.pearl },
  scale: { flexDirection: "row", justifyContent: "space-between" },
  awake: { alignItems: "center", gap: 2 },
  // Round 345: a little smaller with the more compact options panel
  awakeTimer: { fontFamily: fonts.sans, fontSize: 9, letterSpacing: 0.6, color: c.wakeTimer, paddingVertical: 5, paddingHorizontal: 4 },
  awakeB: { fontFamily: fonts.sansBold, color: c.wakeTimerBold },
  alarmChip: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 34, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: "rgba(232,137,74,0.3)", backgroundColor: "rgba(14,10,16,0.5)", alignSelf: "flex-start" },
  alarmChipOn: { borderColor: "rgba(232,137,74,0.6)" },
  alarmChipLabel: { fontFamily: fonts.sans, fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "rgba(255,220,190,0.75)" },
  alarmChipTime: { fontFamily: fonts.sans, fontSize: 12.5, color: "#fde7c8", paddingVertical: 1, paddingHorizontal: 6, borderRadius: 8, borderWidth: 1, borderColor: "rgba(232,137,74,0.35)", backgroundColor: "rgba(40,22,14,0.6)", overflow: "hidden", fontVariant: ["tabular-nums"] },
  alarmRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  colon: { fontFamily: fonts.sans, fontSize: 26, color: c.pearl },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceTertiary },
  stepSign: { fontFamily: fonts.sans, fontSize: 20, color: c.pearl },
  stepVal: { fontFamily: fonts.sans, fontSize: 26, color: c.gold, minWidth: 36, textAlign: "center", fontVariant: ["tabular-nums"] },
  alarmRowSlim: { gap: 4 },
  colonSlim: { fontSize: 22 },
  stepperSlim: { gap: 2 },
  stepValSlim: { fontSize: 22, minWidth: 30 },
  clear: { fontFamily: fonts.sans, fontSize: 12, color: c.faint, textDecorationLine: "underline", paddingVertical: 8 },
  note: { fontFamily: fonts.sans, fontSize: 12, color: c.faint, lineHeight: 18 },
  sun: { gap: 6, alignItems: "flex-end" },
  zone: { fontFamily: fonts.sans, fontSize: 11, color: c.onSurfaceSecondary, textDecorationLine: "underline", textAlign: "right", paddingVertical: 4 },
  pickBack: { flex: 1, backgroundColor: c.backdrop, justifyContent: "center", padding: 32 },
  pickPanel: { width: "100%", maxWidth: 420, alignSelf: "center", maxHeight: "70%", borderRadius: 16, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.divider, padding: 8 },
  pickItem: { fontFamily: fonts.sans, fontSize: 15, color: c.onSurfaceSecondary, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, overflow: "hidden" },
  pickOn: { backgroundColor: c.gold, color: c.surface },
  dawn: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 0.6, color: c.dawnNote, textAlign: "right" },
  guide: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "rgba(28,22,64,0.45)", borderWidth: 1, borderColor: "rgba(253,230,138,0.25)", alignSelf: "flex-start" },
  guideText: { fontFamily: fonts.sans, fontSize: 11, color: "rgba(253,230,138,0.8)", flexShrink: 1 },
  guideEnd: { fontFamily: fonts.sans, fontSize: 12, color: "rgba(229,231,235,0.75)", textDecorationLine: "underline", paddingVertical: 6, paddingHorizontal: 4 },
  foot: { gap: 4, alignItems: "flex-start", marginTop: 10 },
  footRight: { alignItems: "flex-end" },
  tr: { textAlign: "right" },
  vc: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 2 },
  vcDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold, shadowColor: c.gold, shadowOpacity: 0.7, shadowRadius: 5 },
  vcText: { fontFamily: fonts.sans, fontSize: 11.5, color: c.muted },
  vcNum: { fontFamily: fonts.sansBold, color: c.gold },
}));
