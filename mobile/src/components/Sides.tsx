import { Text, View } from "react-native";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS } from "@/src/data";
import { INDEFINITE } from "@/src/hooks/useCycles";
import { litPct } from "@/src/hooks/useSky";
import { fonts, makeStyles } from "@/src/theme";
import { Chip, LinkText, ModeItem, Press, Range, TITLE } from "./ui";
import { AlarmChip, GuideStatus, NeutralFoot, SleepPanel, SunSyncControl } from "./Controls";

type Rotate = { on: boolean; toggle: () => void; mins: number; setMins: (v: number) => void };

export const RotateControl = ({ rotate, prefix, label }: { rotate: Rotate; prefix: string; label: string }) => {
  const st = useStyles();
  return (
    <View style={st.rotate} testID={`${prefix}-control`}>
      <Chip on={rotate.on} onPress={rotate.toggle} icon="refresh-cw" label={label} testID={`${prefix}-button`} />
      {rotate.on && (
        <View style={st.rotatePanel} testID={`${prefix}-panel`}>
          <Text style={st.rotateValue} testID={`${prefix}-interval-value`}>{rotate.mins >= INDEFINITE ? "indefinite" : `every ${rotate.mins} min`}</Text>
          <Range testID={`${prefix}-slider`} value={rotate.mins} min={1} max={INDEFINITE} step={1} onChange={rotate.setMins} />
          <View style={st.scale}><Text style={st.sub}>1 min</Text><Text style={st.sub}>60 min</Text><Text style={st.sub}>∞</Text></View>
        </View>
      )}
    </View>
  );
};

const List = ({ title, ids, activeId, onSelect, testID, onLongTitle, bright, heading = true }: { heading?: boolean; bright?: boolean; title: string; ids: string[]; activeId: string; onSelect: (i: number) => void; testID: string; onLongTitle?: () => void }) => {
  const st = useStyles();
  return (
    <View style={[st.list, bright && st.listBright]} testID={testID}>
      {heading && <Press onLongPress={onLongTitle} testID={`${testID}-label`} hitSlop={2}><Text style={st.label}>{title}</Text></Press>}
      {ids.map((id) => {
        const i = EFFECTS.findIndex((e) => e.id === id);
        return <ModeItem key={id} label={EFFECTS[i].name} active={id === activeId} onPress={() => onSelect(i)} testID={`mode-list-item-${id}`} />;
      })}
    </View>
  );
};

// Round 244: each side's options are just its list and one "more..."; part="more" is what that panel holds
type Part = { part?: "list" | "more"; moreOn?: boolean; onMore?: () => void };
// Round 247: the playing mode's NHS link lives inside "more...", no longer under the list
const NhsLink = ({ id }: { id: string }) => {
  const st = useStyles();
  return NHS[id] ? <LinkText label={`NHS: ${NHS[id][0]} ↗`} url={NHS[id][1]} testID="nhs-mode-link" style={st.nhs} /> : null;
};
const MoreButton = ({ on, onPress }: { on?: boolean; onPress?: () => void }) => (
  <Chip on={!!on} onPress={() => onPress?.()} icon="more-horizontal" label="more..." testID="more-button" />
);

export type NightProps = Part & {
  heading?: boolean; foot?: boolean; wide?: boolean; colW?: number; bright?: boolean; activeId: string; showAcid: boolean; onSelect: (i: number) => void; onRevealAcid: () => void;
  guide: { step: number; end: () => void }; onGuide: () => void;
  showSleepPanel: boolean; sleep: boolean; nowSleep: boolean; sleepMins: number; setSleepMins: (v: number) => void; sleepLeft: number; toggleSleep: () => void; never: boolean;
  rotate: Rotate; hum: boolean; silent: boolean; toggleHum: () => void;
  moon: { on: boolean; toggle: () => void; phase: { name: string; lit: number } };
  drift: boolean; toggleDrift: () => void; dripOn: boolean; openDrip: () => void; openNotes: () => void; screenOff: () => void;
  awake: any; keepDream: () => void; dreamKept: boolean; acidOn: boolean; toggleAcid: () => void; onLegal: () => void;
};

// Round 223: sleep options down the left (the night side)
export const NightSide = (p: NightProps) => {
  const st = useStyles();
  const ids = EFFECTS.map((e) => e.id).filter((id) => !((ACID_MODES.includes(id) && !p.showAcid) || id === "milkyway" || MORNING_MODES.includes(id)));
  if (p.part === "more") {
    return (
      <View style={st.panelBody} testID="night-more">
        <View style={st.wrap}>
          <Chip on={p.sleep} disabled={p.never} onPress={p.toggleSleep} icon="moon" label="sleep" testID="sleep-button" />
          <RotateControl rotate={p.rotate} prefix="rotate" label="dream" />
          <Chip on={p.hum && !p.silent} disabled={p.silent} onPress={p.toggleHum} icon={p.hum && !p.silent ? "volume-2" : "volume-x"} label="hum" testID="hum-button" />
          <Chip on={p.moon.on} onPress={p.moon.toggle} icon="circle" label="moon sync" testID="moon-sync-button" />
          <Chip on={p.drift} onPress={p.toggleDrift} icon="move" label="drift" testID="drift-button" />
          <Chip on={p.dripOn} onPress={p.openDrip} icon="droplet" label="drip" testID="drip-button" />
          <Chip on={false} onPress={p.openNotes} icon="feather" label="night notes" testID="notes-button" />
          <Chip on={false} onPress={p.screenOff} icon="eye-off" label="screen off" testID="screen-off-button" />
          <AlarmChip awake={p.awake} />
          {p.activeId === "dreaming" && <Chip on={p.dreamKept} onPress={p.keepDream} icon="download" label={p.dreamKept ? "kept" : "keep this dream"} testID="dream-journal-button" />}
          {p.showAcid && <Chip on={p.acidOn} onPress={p.toggleAcid} icon="zap" label="303" testID="acid-sounds-button" />}
        </View>
        <NhsLink id={p.activeId} />
        {p.moon.on && <Text style={st.sub} testID="moon-phase">{p.moon.phase.name}, {litPct(p.moon.phase.lit)}% lit</Text>}
        {p.guide.step < 0 && <Text style={st.guideLink} onPress={p.onGuide} testID="guide-button">guided night</Text>}
        <NeutralFoot onLegal={p.onLegal} />
      </View>
    );
  }
  return (
    <View style={st.side} testID="side-night">
      <List bright={p.bright} heading={p.heading} title="sleepless modes" ids={ids} activeId={p.activeId} onSelect={p.onSelect} testID="mode-list" onLongTitle={p.onRevealAcid} />
      <MoreButton on={p.moreOn} onPress={p.onMore} />
      {/* running statuses stay readable under the list */}
      <GuideStatus step={p.guide.step} onEnd={p.guide.end} />
      {p.showSleepPanel && <SleepPanel sleep={p.sleep} live={p.nowSleep} mins={p.sleepMins} setMins={p.setSleepMins} leftMs={p.sleepLeft} onToggle={p.toggleSleep} />}
      {p.drift && <Text style={st.driftStop} onPress={p.toggleDrift} testID="drift-stop-button">stop drifting</Text>}
    </View>
  );
};

export type WakeProps = Part & { heading?: boolean; foot?: boolean; wide?: boolean; colW?: number; activeId: string; onSelect: (i: number) => void; rotate: Rotate; sync: any; onLegal: () => void };

// the morning side: only the wake / morning options, on the right
export const WakeSide = (p: WakeProps) => {
  const st = useStyles();
  if (p.part === "more") {
    return (
      <View style={[st.panelBody, st.sideRight]} testID="morning-more">
        <View style={[st.wrap, st.wrapRight]}>
          <RotateControl rotate={p.rotate} prefix="morning-rotate" label="morning dream" />
          <SunSyncControl sync={p.sync} />
        </View>
        <NhsLink id={p.activeId} />
        <NeutralFoot onLegal={p.onLegal} right />
      </View>
    );
  }
  return (
    <View style={[st.side, st.sideRight]} testID="side-wake">
      <List bright heading={p.heading} title="morning modes" ids={MORNING_MODES} activeId={p.activeId} onSelect={p.onSelect} testID="morning-list" />
      <MoreButton on={p.moreOn} onPress={p.onMore} />
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  side: { gap: 12, alignItems: "flex-start", paddingBottom: 24 },
  sideRight: { alignItems: "flex-end" },
  panelBody: { gap: 12, alignItems: "flex-start" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "flex-start" },
  wrapRight: { justifyContent: "flex-end" },
  list: { gap: 2, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 16, backgroundColor: c.listBg, alignSelf: "stretch" },
  listBright: { backgroundColor: c.brightBg },
  label: { ...TITLE, paddingLeft: 10, paddingVertical: 6 },
  nhs: { color: c.pearl, opacity: 0.85, fontSize: 13, paddingLeft: 10, paddingVertical: 8, textDecorationLine: "none" },
  rotate: { gap: 8 },
  rotatePanel: { width: 210, padding: 12, borderRadius: 14, backgroundColor: "rgba(14,12,22,0.82)", borderWidth: 1, borderColor: "rgba(201,184,255,0.2)", gap: 4 },
  rotateValue: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: c.pearl },
  scale: { flexDirection: "row", justifyContent: "space-between" },
  sub: { fontFamily: fonts.sans, fontSize: 11, color: c.mist },
  driftStop: { fontFamily: fonts.sans, fontSize: 12, color: c.amber, textDecorationLine: "underline", paddingVertical: 8 },
  guideLink: { fontFamily: fonts.sans, fontSize: 13, color: c.amber, textDecorationLine: "underline", paddingVertical: 8 },
}));
