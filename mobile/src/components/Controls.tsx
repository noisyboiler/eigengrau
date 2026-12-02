import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CHARITIES, CHARITY_LINES, GUIDE, fmtLeft, nameOf } from "@/src/data";
import { hhmm, sunState, ZONES } from "@/src/hooks/useSky";
import { useVisitorCount } from "@/src/hooks/useAccount";
import { storage } from "@/src/utils/storage";
import { Scaled, useUiScale } from "@/src/hooks/useUiScale";
import { fonts, makeStyles } from "@/src/theme";
import { Chip, LinkText, ModeItem, P, Press, Range, Sheet } from "./ui";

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

const Stepper = ({ label, onMinus, onPlus, testID }: { label: string; onMinus: () => void; onPlus: () => void; testID: string }) => {
  const st = useStyles();
  return (
    <View style={st.stepper}>
      <Press style={st.stepBtn} onPress={onMinus} testID={`${testID}-minus`} label="earlier"><Text style={st.stepSign}>–</Text></Press>
      <Text style={st.stepVal} testID={testID}>{label}</Text>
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

// Awake.js: "wake", bottom right; the music rises over a set time, optionally at a clock time
export const AwakeCorner = ({ awake, disabled, onToggle = awake.toggle }: { awake: Awake; disabled: boolean; onToggle?: () => void }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <View style={st.awake} testID="awake-corner">
      <View style={disabled ? { opacity: 0.35 } : null} pointerEvents={disabled ? "none" : "auto"}>
        <ModeItem label="wake" active={awake.on} onPress={onToggle} testID="awake-button" big={25} color="#c2510f" />
      </View>
      <Press onPress={() => setOpen(true)} testID="awake-timer" label="wake timer">
        <Text style={st.awakeTimer}>{awake.on ? <>rising · <Text style={st.awakeB} testID="awake-countdown">{fmtLeft(awake.left)}</Text></>
          : <>rise over <Text style={st.awakeB} testID="awake-mins-value">{awake.mins}</Text> min{awake.alarm ? <> · at <Text style={st.awakeB} testID="awake-alarm-value">{awake.alarm}</Text></> : null}</>}</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="wake" testID="awake-panel">
        <P>music rises over <Text style={st.b}>{awake.mins}</Text> min</P>
        <Range testID="awake-slider" value={awake.mins} min={1} max={60} step={1} onChange={awake.setMins} />
        <View style={st.scale}><Text style={st.sub}>1m</Text><Text style={st.sub}>60m</Text></View>
        <P>start rising at</P>
        <AlarmSetter awake={awake} prefix="awake-alarm" />
      </Sheet>
    </View>
  );
};

// the "start rising at" clock time; the morning wake panel and the night-side chip set the same alarm
const AlarmSetter = ({ awake, prefix }: { awake: Awake; prefix: string }) => {
  const st = useStyles();
  return (
    <>
      <View style={st.alarmRow}>
        <Stepper label={awake.alarm ? awake.alarm.slice(0, 2) : "--"} onMinus={() => awake.setAlarm(shift(awake.alarm, -60))} onPlus={() => awake.setAlarm(shift(awake.alarm, 60))} testID={`${prefix}-hour`} />
        <Text style={st.colon}>:</Text>
        <Stepper label={awake.alarm ? awake.alarm.slice(3) : "--"} onMinus={() => awake.setAlarm(shift(awake.alarm, -5))} onPlus={() => awake.setAlarm(shift(awake.alarm, 5))} testID={`${prefix}-minute`} />
      </View>
      {awake.alarm ? <Text style={st.clear} onPress={() => awake.setAlarm("")} testID={`${prefix}-clear`}>no alarm</Text> : null}
      <Text style={st.note}>{awake.alarm ? "leave Eigengrau playing (the phone can be locked); a running SLEEP timer will end and the music rises" : "set a time for a soft morning alarm"}</Text>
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

// sunSync.js: sun sync with its place picker
export const SunSyncControl = ({ sync }: { sync: { on: boolean; toggle: () => void; zone: string; setZone: (z: string) => void; note: string } }) => {
  const st = useStyles();
  const [pick, setPick] = useState(false);
  const s = sunState(sync.zone);
  const zoneName = sync.zone === "here" ? "my location" : ZONES.find((z) => z[0] === sync.zone)?.[1] || "United Kingdom";
  return (
    <View style={st.sun} testID="sun-sync">
      <Chip on={sync.on} onPress={sync.toggle} icon="sunrise" label="sun sync" testID="sun-sync-button" />
      {sync.on && <Text style={st.zone} onPress={() => setPick(true)} testID="sun-zone-select">{zoneName} · sunrise {hhmm(s.rise, sync.zone)} · sunset {hhmm(s.set, sync.zone)}</Text>}
      {!!sync.note && <Text style={st.sub} testID="sun-location-note">{sync.note}</Text>}
      <Modal visible={pick} transparent animationType="fade" onRequestClose={() => setPick(false)}>
        <Pressable style={st.pickBack} onPress={() => setPick(false)} testID="sun-zone-backdrop">
          <View style={st.pickPanel}>
            <ScrollView>
              {[["here", "my location"] as [string, string], ...ZONES.map((z) => [z[0], z[1]] as [string, string])].map(([id, name]) => (
                <Text key={id} style={[st.pickItem, sync.zone === id && st.pickOn]} onPress={() => { sync.setZone(id); setPick(false); }} testID={`sun-zone-${id}`}>{name}</Text>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export const DawnNote = ({ on, zone }: { on: boolean; zone: string }) => {
  const st = useStyles();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(id); }, []);
  if (!on) return null;
  const next = sunState(zone, now).nextRise;
  if (!next) return null;
  const mins = Math.max(1, Math.round((next - now) / 60000));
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

// one charity per visit, the visitor count and legal & privacy
let spot: [string, string, string] = CHARITIES[0];
storage.getItem("eigengrau-charity-visit", 0).then((n) => {
  const v = (Number(n) || 0) + 1;
  storage.setItem("eigengrau-charity-visit", v);
  spot = CHARITIES[v % CHARITIES.length];
});
export const NeutralFoot = ({ onLegal, right }: { onLegal: () => void; right?: boolean }) => {
  const st = useStyles();
  const count = useVisitorCount();
  const [name, href, id] = spot;
  return (
    <View style={[st.foot, right && st.footRight]} testID="neutral-foot">
      <LinkText label={name} url={href} testID={id} />
      <Text style={[st.cfLine, right && st.tr]} testID="charity-spotlight-line">{CHARITY_LINES[id]}</Text>
      {!!count && <View style={st.vc} testID="visitor-count"><View style={st.vcDot} /><Text style={st.vcText}><Text style={st.vcNum} testID="visitor-count-number">{count}</Text> sleepless {count === 1 ? "soul" : "souls"} here now</Text></View>}
      <Text style={st.legal} onPress={onLegal} testID="legal-link">legal &amp; privacy</Text>
    </View>
  );
};

// Round 243: a quiet "more" at the end of each side's options; its little panel holds charity, visitor count and legal
export const MoreFoot = ({ onLegal, right }: { onLegal: () => void; right?: boolean }) => {
  const st = useStyles();
  const ui = useUiScale();
  const ref = useRef<any>(null);
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const close = () => setAt(null);
  const toggle = () => (at ? close() : ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => setAt({ x, y, w, h })));
  // the panel opens just below "more" when there is room, otherwise just above it; laid out in phone points
  const below = at && (ui.height - at.y - at.h) / ui.s > 260;
  const pos = at && {
    ...(right ? { right: Math.max(12, (ui.width - at.x - at.w) / ui.s) } : { left: Math.max(12, at.x / ui.s) }),
    ...(below ? { top: (at.y + at.h) / ui.s + 6 } : { bottom: (ui.height - at.y) / ui.s + 6 }),
  };
  return (
    <View ref={ref} collapsable={false} style={[st.more, right && st.moreRight]}>
      <Chip on={!!at} onPress={toggle} icon="more-horizontal" label="more" testID="more-button" />
      <Modal visible={!!at} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} testID="more-backdrop" accessibilityLabel="close more" />
        <Scaled>
          <View style={[st.morePanel, pos]} testID="more-panel">
            <NeutralFoot onLegal={() => { close(); setTimeout(onLegal, 350); }} right={right} />
          </View>
        </Scaled>
      </Modal>
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  more: { alignSelf: "flex-start", marginTop: 4 },
  moreRight: { alignSelf: "flex-end" },
  morePanel: { position: "absolute", width: 250, paddingHorizontal: 14, paddingBottom: 10, borderRadius: 14, backgroundColor: "rgba(14,12,22,0.92)", borderWidth: 1, borderColor: "rgba(201,184,255,0.2)" },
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
  awake: { alignItems: "flex-end", gap: 2 },
  awakeTimer: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 0.6, color: c.wakeTimer, paddingVertical: 6, paddingHorizontal: 4 },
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
  cfLine: { fontFamily: fonts.sans, fontStyle: "italic", fontSize: 11, lineHeight: 16, color: c.faint },
  vc: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 2 },
  vcDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold, shadowColor: c.gold, shadowOpacity: 0.7, shadowRadius: 5 },
  vcText: { fontFamily: fonts.sans, fontSize: 11.5, color: c.muted },
  vcNum: { fontFamily: fonts.sansBold, color: c.gold },
  legal: { fontFamily: fonts.sans, fontSize: 11, color: c.faint, textDecorationLine: "underline", paddingVertical: 6 },
}));
