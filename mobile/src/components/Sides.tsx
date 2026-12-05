import { Text, View } from "react-native";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS } from "@/src/data";
import { fonts, makeStyles } from "@/src/theme";
import { LinkText, ModeItem, Press, TITLE } from "./ui";
import { DawnNote, SleepPanel } from "./Controls";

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

// Round 259: the playing mode's NHS link is always on screen (under the list when it's open,
// otherwise under the top-left MODES link); "really important", so never hidden in "more..."
export const NhsLink = ({ id, size = 14 }: { id: string; size?: number }) => {
  const st = useStyles();
  return NHS[id] ? <LinkText label={`NHS: ${NHS[id][0]} ↗`} url={NHS[id][1]} testID="nhs-mode-link" style={[st.nhs, { fontSize: size }]} /> : null;
};
export type NightProps = {
  heading?: boolean; bright?: boolean; activeId: string; showAcid: boolean; onSelect: (i: number) => void; onRevealAcid: () => void;
  nowSleep: boolean; sleepMins: number; setSleepMins: (v: number) => void; sleepLeft: number;
};

// Round 223: sleep options down the left (the night side)
export const NightSide = (p: NightProps) => {
  const st = useStyles();
  const ids = EFFECTS.map((e) => e.id).filter((id) => !((ACID_MODES.includes(id) && !p.showAcid) || id === "milkyway" || MORNING_MODES.includes(id)));
  return (
    <View style={st.side} testID="side-night">
      <List bright={p.bright} heading={p.heading} title="sleepless modes" ids={ids} activeId={p.activeId} onSelect={p.onSelect} testID="mode-list" onLongTitle={p.onRevealAcid} />
      <NhsLink id={p.activeId} size={17} />
      {/* Round 264: no "more..."; only the Milky Way countdown and the sunrise note stay under the list */}
      {p.nowSleep && <SleepPanel sleep={false} live mins={p.sleepMins} setMins={p.setSleepMins} leftMs={p.sleepLeft} onToggle={() => {}} />}
      <DawnNote />
    </View>
  );
};

export type WakeProps = { heading?: boolean; activeId: string; onSelect: (i: number) => void };

// the morning side: only the wake / morning options, on the right
export const WakeSide = (p: WakeProps) => {
  const st = useStyles();
  return (
    <View style={[st.side, st.sideRight]} testID="side-wake">
      <List bright heading={p.heading} title="morning modes" ids={MORNING_MODES} activeId={p.activeId} onSelect={p.onSelect} testID="morning-list" />
      <NhsLink id={p.activeId} size={17} />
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
