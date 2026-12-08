import { type ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, Text, View } from "react-native";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS } from "@/src/data";
import { fonts, makeStyles } from "@/src/theme";
import { LinkText, ModeItem, Press, TITLE } from "./ui";
import { DawnNote, SleepPanel } from "./Controls";

// Round 298: the secret modes' 30 seconds on the hour ease in, in faint gold
const SecretIn = ({ children }: { children: ReactNode }) => {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(o, { toValue: 1, duration: 1500, useNativeDriver: false }).start(); }, [o]);
  return <Animated.View style={{ opacity: o }}>{children}</Animated.View>;
};
const SECRET_GOLD = "rgba(253,230,138,0.82)";

// Round 301: the wakened side opening before sunrise brightens gently into life over about 6 s (from the faded look; no flashing)
export const Bloom = ({ at, from, children }: { at?: number; from: number; children: ReactNode }) => {
  const fresh = !!at && Date.now() - at < 6000;
  const o = useRef(new Animated.Value(fresh ? from : 1)).current;
  useEffect(() => {
    if (!at || Date.now() - at >= 6000) return;
    o.setValue(from);
    Animated.timing(o, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.ease), useNativeDriver: false }).start();
  }, [at, from, o]);
  return <Animated.View style={{ opacity: o }} testID={fresh ? "wake-bloom" : undefined}>{children}</Animated.View>;
};

// Round 298: a side the sky has closed shows faded (seen, never picked), with a quiet note of when it opens
const List = ({ title, ids, activeId, onSelect, testID, onLongTitle, bright, heading = true, faded, note, gold = [], eigId }: { heading?: boolean; bright?: boolean; title: string; ids: string[]; activeId: string; onSelect: (i: number) => void; testID: string; onLongTitle?: () => void; faded?: boolean; note?: string; gold?: string[]; eigId?: string }) => {
  const st = useStyles();
  return (
    <View style={[st.list, bright && st.listBright]} testID={testID}>
      {faded && <Text style={st.fadedNote} testID={`${testID}-faded-note`}>{note}</Text>}
      {heading && <Press onLongPress={onLongTitle} testID={`${testID}-label`} hitSlop={2}><Text style={st.label}>{title}</Text></Press>}
      <View>
        {ids.map((id) => {
          const i = EFFECTS.findIndex((e) => e.id === id);
          // Round 300: Eigengrau is never faded, and always works
          const off = faded && id !== "eigengrau";
          const item = <ModeItem key={id} label={EFFECTS[i].name} active={!off && id === activeId} onPress={() => { if (!off) onSelect(i); }} testID={id === "eigengrau" && eigId ? eigId : `mode-list-item-${id}`}
            color={gold.includes(id) ? SECRET_GOLD : undefined} a11y={off ? `${EFFECTS[i].name}: ${note}` : undefined} />;
          if (off) return <View key={id} style={st.faded} accessibilityState={{ disabled: true }}>{item}</View>;
          return gold.includes(id) ? <SecretIn key={id}>{item}</SecretIn> : item;
        })}
      </View>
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
  faded?: boolean; secretHour?: boolean;
};

// Round 223: sleep options down the left (the night side)
export const NightSide = (p: NightProps) => {
  const st = useStyles();
  const ids = EFFECTS.map((e) => e.id).filter((id) => !((ACID_MODES.includes(id) && !p.showAcid) || id === "milkyway" || MORNING_MODES.includes(id)));
  return (
    <View style={st.side} testID="side-night">
      <List bright={p.bright} heading={p.heading} title="sleepless modes" ids={ids} activeId={p.activeId} onSelect={p.onSelect} testID="mode-list" onLongTitle={p.onRevealAcid}
        faded={p.faded} note="opens an hour before sunset" gold={p.secretHour ? ACID_MODES : []} />
      {!p.faded && <NhsLink id={p.activeId} size={17} />}
      {/* Round 264: no "more..."; only the Milky Way countdown and the sunrise note stay under the list */}
      {!p.faded && p.nowSleep && <SleepPanel sleep={false} live mins={p.sleepMins} setMins={p.setSleepMins} leftMs={p.sleepLeft} onToggle={() => {}} />}
      {!p.faded && <DawnNote />}
    </View>
  );
};

// unlocked (Round 306): a secret mode picked in override stays in the open wakened list too
export type WakeProps = { heading?: boolean; activeId: string; onSelect: (i: number) => void; faded?: boolean; showSecret?: boolean; unlocked?: boolean; bloom?: number };

// the morning side: only the wake / morning options, on the right
export const WakeSide = (p: WakeProps) => {
  const st = useStyles();
  return (
    <View style={[st.side, st.sideRight]} testID="side-wake">
      {/* Round 298: by day the secret modes' hourly 30 seconds show here */}
      {/* Round 300: Eigengrau sits at the top of the wakened list too */}
      <Bloom at={p.faded ? undefined : p.bloom} from={0.32}>
        <List bright heading={p.heading} title="morning modes" ids={["eigengrau", ...MORNING_MODES, ...((p.showSecret || p.unlocked) && !p.faded ? ACID_MODES : [])]} activeId={p.activeId} onSelect={p.onSelect} testID="morning-list"
          faded={p.faded} note="opens an hour before sunrise" gold={p.showSecret ? ACID_MODES : []} eigId="morning-list-item-eigengrau" />
      </Bloom>
      {!p.faded && <NhsLink id={p.activeId} size={17} />}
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
  faded: { opacity: 0.32 },
  fadedNote: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 1.5, color: "rgba(255,255,255,0.72)", paddingHorizontal: 10, paddingTop: 4, paddingBottom: 8 },
  nhs: { color: c.pearl, opacity: 0.85, fontSize: 13, paddingLeft: 10, paddingVertical: 8, textDecorationLine: "none" },
  rotate: { gap: 8 },
  rotatePanel: { width: 210, padding: 12, borderRadius: 14, backgroundColor: "rgba(14,12,22,0.82)", borderWidth: 1, borderColor: "rgba(201,184,255,0.2)", gap: 4 },
  rotateValue: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: c.pearl },
  scale: { flexDirection: "row", justifyContent: "space-between" },
  sub: { fontFamily: fonts.sans, fontSize: 11, color: c.mist },
  driftStop: { fontFamily: fonts.sans, fontSize: 12, color: c.amber, textDecorationLine: "underline", paddingVertical: 8 },
  guideLink: { fontFamily: fonts.sans, fontSize: 13, color: c.amber, textDecorationLine: "underline", paddingVertical: 8 },
}));
