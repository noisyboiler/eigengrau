import { type ReactNode, useEffect, useRef, useState } from "react";
import { engine } from "@/src/audio/engine";
import { Animated, Easing, Text, View } from "react-native";
import { ACID_MODES, EFFECTS, MORNING_MODES, NHS } from "@/src/data";
import { DistractionMix } from "@/src/components/Distraction";
import { fonts, makeStyles } from "@/src/theme";
import { LinkText, ModeItem, Press, TITLE } from "./ui";
import { DawnNote, SleepPanel } from "./Controls";

const SECRET_GOLD = "rgba(253,230,138,0.82)";

// Round 310 (website ModeList BeatItem): the secret "beats" turns the site's own trip-hop beat on (audible within ~4 s,
// full over ~75 s) or off (fades out over 4 s), at any time, on either side
export const useBeatOn = () => {
  const [on, setOn] = useState(() => engine.beatOn());
  useEffect(() => engine.onBeat(() => setOn(engine.beatOn())), []);
  return on;
};
const BeatItem = ({ where, big }: { where: string; big?: number }) => {
  const on = useBeatOn();
  return <ModeItem secret label="beats" active={on} big={big} color={SECRET_GOLD} onPress={() => engine.toggleBeat()} testID={`${where}-beat-item`}
    a11y={on ? "beats is on: tap to fade the trip-hop beat out" : "beats: slowly bring in the trip-hop beat"} />;
};

// Round 321 (website ModeList AcidItem): picking "acid" starts the acid rave, again stops it
export type Acid = { on: boolean; toggle: () => void };
const AcidItem = ({ where, acid, big }: { where: string; acid: Acid; big?: number }) => (
  <ModeItem secret label="acid" active={acid.on} big={big} color={SECRET_GOLD} onPress={acid.toggle} testID={`${where}-acid-item`}
    a11y={acid.on ? "acid is on: tap to stop the acid rave" : "acid: start the acid rave, a colourful flashing effect"} />
);

// Round 325 (website SecretRow): the secret modes (braindance, beats, acid) sit in a small gold row just above the options
// link, never in the main lists; it eases in over 1.2 s and, after its 5 minutes, fades away (leaving)
// Round 327: over its 5 minutes (dimSecs) the row dims slowly and evenly to 45%, staying readable; the hourly reveal (0) doesn't dim
export const SecretRow = ({ activeId, acid, onSelect, bottom, small, leaving, dimSecs }: { activeId: string; acid: Acid; onSelect: (i: number) => void; bottom: number; small: boolean; leaving: boolean; dimSecs: number }) => {
  const st = useStyles();
  const o = useRef(new Animated.Value(0)).current;
  const dim = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(o, { toValue: leaving ? 0 : 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: false }).start(); }, [o, leaving]);
  useEffect(() => {
    dim.setValue(1);
    if (dimSecs) Animated.timing(dim, { toValue: 0.45, duration: dimSecs * 1000, easing: Easing.linear, useNativeDriver: false }).start();
  }, [dim, dimSecs]);
  const big = small ? 13 : 15;
  return (
    <Animated.View style={[st.row, { bottom, opacity: Animated.multiply(o, dim) }]} pointerEvents={leaving ? "none" : "box-none"} testID="secret-row" accessibilityLabel="Secret modes">
      {ACID_MODES.map((id) => { const i = EFFECTS.findIndex((e) => e.id === id); return (
        <ModeItem key={id} secret label={EFFECTS[i].name} big={big} color={SECRET_GOLD} active={id === activeId} onPress={() => onSelect(i)} testID={`secret-row-${id}`} />
      ); })}
      <BeatItem where="footer" big={big} />
      <AcidItem where="footer" acid={acid} big={big} />
    </Animated.View>
  );
};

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

// Round 298: a side the sky has closed shows faded, with a quiet note of when it opens (Round 326: its modes can still be picked)
const List = ({ title, ids, activeId, onSelect, testID, onLongTitle, bright, heading = true, faded, note, eigId }: { heading?: boolean; bright?: boolean; title: string; ids: string[]; activeId: string; onSelect: (i: number) => void; testID: string; onLongTitle?: () => void; faded?: boolean; note?: string; eigId?: string }) => {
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
          // Round 326: faded modes can be picked and played too (still a button for screen readers); the playing one is a little brighter
          const item = <ModeItem key={id} label={EFFECTS[i].name} active={id === activeId} onPress={() => onSelect(i)} testID={id === "eigengrau" && eigId ? eigId : `mode-list-item-${id}`}
            a11y={off ? `${EFFECTS[i].name}${id === activeId ? ", playing" : ""}: ${note}` : undefined} />;
          return off ? <View key={id} style={id === activeId ? st.fadedOn : st.faded}>{item}</View> : item;
        })}
      </View>
    </View>
  );
};

// Round 259: the playing mode's NHS link is always on screen (under the list when it's open,
// otherwise under the top-left MODES link); "really important", so never hidden in "more..."
export const NhsLink = ({ id, size = 14 }: { id: string; size?: number }) => {
  const st = useStyles();
  if (!NHS[id]) return null;
  const link = <LinkText label={`NHS: ${NHS[id][0]} ↗`} url={NHS[id][1]} testID="nhs-mode-link" style={[st.nhs, { fontSize: size }]} />;
  // Round 335: distraction's "mix" sits just under its NHS link
  return id === "distraction" ? <View>{link}<DistractionMix /></View> : link;
};
export type NightProps = {
  heading?: boolean; bright?: boolean; activeId: string; onSelect: (i: number) => void; onRevealAcid: () => void;
  nowSleep: boolean; sleepMins: number; setSleepMins: (v: number) => void; sleepLeft: number; faded?: boolean;
};

// Round 223: sleep options down the left (the night side)
export const NightSide = (p: NightProps) => {
  const st = useStyles();
  // Round 325: the secret modes are never in the lists (they have their own row above the options link)
  const ids = EFFECTS.map((e) => e.id).filter((id) => !(ACID_MODES.includes(id) || id === "milkyway" || MORNING_MODES.includes(id)));
  return (
    <View style={st.side} testID="side-night">
      <List bright={p.bright} heading={p.heading} title="sleepless modes" ids={ids} activeId={p.activeId} onSelect={p.onSelect} testID="mode-list" onLongTitle={p.onRevealAcid}
        faded={p.faded} note="opens an hour before sunset" />
      {/* Round 335: a mode picked from a faded list plays, so its NHS link (and distraction's mix) show there too */}
      <NhsLink id={p.activeId} size={17} />
      {/* Round 264: no "more..."; only the Milky Way countdown and the sunrise note stay under the list */}
      {!p.faded && p.nowSleep && <SleepPanel sleep={false} live mins={p.sleepMins} setMins={p.setSleepMins} leftMs={p.sleepLeft} onToggle={() => {}} />}
      {!p.faded && <DawnNote />}
    </View>
  );
};

export type WakeProps = { heading?: boolean; activeId: string; onSelect: (i: number) => void; faded?: boolean; bloom?: number };

// the morning side: only the wake / morning options, on the right
export const WakeSide = (p: WakeProps) => {
  const st = useStyles();
  return (
    <View style={[st.side, st.sideRight]} testID="side-wake">
      {/* Round 300: Eigengrau sits at the top of the wakened list too */}
      <Bloom at={p.faded ? undefined : p.bloom} from={0.32}>
        <List bright heading={p.heading} title="morning modes" ids={["eigengrau", ...MORNING_MODES]} activeId={p.activeId} onSelect={p.onSelect} testID="morning-list"
          faded={p.faded} note="opens an hour before sunrise" eigId="morning-list-item-eigengrau" />
      </Bloom>
      {!p.faded && <NhsLink id={p.activeId} size={17} />}
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  row: { position: "absolute", left: 12, right: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 4 },
  side: { gap: 12, alignItems: "flex-start", paddingBottom: 24 },
  sideRight: { alignItems: "flex-end" },
  panelBody: { gap: 12, alignItems: "flex-start" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "flex-start" },
  wrapRight: { justifyContent: "flex-end" },
  list: { gap: 2, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 16, backgroundColor: c.listBg, alignSelf: "stretch" },
  listBright: { backgroundColor: c.brightBg },
  label: { ...TITLE, paddingLeft: 10, paddingVertical: 6 },
  faded: { opacity: 0.32 },
  fadedOn: { opacity: 0.7 },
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
