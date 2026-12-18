// Round 333 (website StoryBook.js): "story book" in the options panel opens "listen to a story": links to Audible and
// Nosy Crow (links only; nothing of theirs is copied or embedded; they open in the phone's browser) and the
// "Eigengrau volume" slider, which turns down only the app's own sound so it can play under a story.
// Round 335 (website DistractionMix.js): while distraction plays, "mix" (under its NHS link) opens the four noise sliders
// (0-200%, "off" at 0) and the 30 minute sleep fade switch. Both are kept for the session (the engine holds them).
import { useEffect, useReducer, useState } from "react";
import { Switch, Text, View } from "react-native";
import { engine, NOISES, type Noise } from "@/src/audio/engine";
import { Btn, LinkText, ModeItem, P, Press, Range, Sheet } from "@/src/components/ui";
import { colors, fonts, makeStyles } from "@/src/theme";

const LINKS = [
  { id: "audible", name: "Audible", note: "bedtime stories and sleep", href: "https://www.audible.co.uk/ep/sleep-for-members" },
  { id: "nosy-crow", name: "Nosy Crow", note: "Stories Aloud, free", href: "https://nosycrow.com/stories-aloud-free-audiobooks/" },
];
const LABEL: Record<Noise, string> = { rain: "rain", cafe: "café", traffic: "traffic", fan: "fan", waves: "waves", fire: "fire" };

export const StoryBook = ({ big }: { big?: number }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  const [vol, setVol] = useState(() => Math.round(engine.vol * 100));
  const change = (v: number) => { setVol(v); engine.setVolume(v / 100); };
  return (
    <View testID="story-book">
      <ModeItem label="story book" active={open} big={big} color="#c2510f" onPress={() => setOpen(true)} testID="story-book-button"
        a11y="story book: links to Audible and Nosy Crow stories, and a volume slider for Eigengrau's own sound" />
      <Sheet open={open} onClose={() => setOpen(false)} title="story book" testID="story-book-panel">
        <Text style={st.sub}>listen to a story</Text>
        {LINKS.map((l) => (
          <View key={l.id} style={st.linkRow}>
            <LinkText label={`${l.name} ↗`} url={l.href} testID={`story-link-${l.id}`} style={st.storyA} />
            <Text style={st.note}>{l.note}</Text>
          </View>
        ))}
        <Text style={[st.sub, st.gap]} accessibilityLabel={`Eigengrau volume ${vol}%`}>eigengrau volume <Text style={st.b} testID="story-volume-value">{vol}%</Text></Text>
        <Range testID="story-volume-slider" value={vol} min={0} max={100} step={1} onChange={change} />
        <P style={st.small}>opens in your browser; turn Eigengrau down to play under a story. The wakeup alarm still rises at full volume.</P>
        <Btn soft label="close" onPress={() => setOpen(false)} testID="story-book-close" />
      </Sheet>
    </View>
  );
};

const useDistractionState = () => {
  const [, redraw] = useReducer((x: number) => x + 1, 0);
  useEffect(() => { const off = engine.onDistraction(redraw); const id = setInterval(redraw, 1000); return () => { off(); clearInterval(id); }; }, []);
};

export const fadeStatus = () => {
  const left = engine.fadeLeft();
  return !engine.fade ? "sleep fade off" : left > 0 ? `softening to silence, ${Math.ceil(left / 60000)} min left` : "faded to silence";
};

export const DistractionMix = () => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  useDistractionState();
  return (
    <View testID="distraction-mix">
      <Press style={st.mixBtn} onPress={() => setOpen(true)} testID="distraction-mix-button" hitSlop={8}
        label="mix: turn each Distraction noise up or down, and the 30 minute sleep fade">
        <Text style={st.mix}>mix</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="Distraction mix" testID="distraction-mix-panel">
        {NOISES.map((n) => (
          <View key={n} style={st.row}>
            <Text style={st.sub}>{LABEL[n]} <Text style={st.b} testID={`mix-value-${n}`}>{engine.mix[n] ? `${engine.mix[n] * 2}%` : "off"}</Text></Text>
            <Range testID={`mix-slider-${n}`} value={engine.mix[n]} min={0} max={100} step={1} onChange={(v) => engine.setMix(n, v)} />
          </View>
        ))}
        <View style={st.fade}>
          <Switch value={engine.fade} onValueChange={(v) => engine.setFade(v)} testID="mix-fade-switch"
            accessibilityLabel="sleep fade: soften every noise to silence over 30 minutes"
            trackColor={{ false: "rgba(201,184,255,0.25)", true: colors.gold }} thumbColor={engine.fade ? colors.surface : colors.mist}
            {...({ activeThumbColor: colors.surface } as object)} />
          <Text style={[st.sub, st.flex]} testID="mix-fade-status" accessibilityLiveRegion="polite">{fadeStatus()}</Text>
        </View>
        <Btn soft label="close" onPress={() => setOpen(false)} testID="distraction-mix-close" />
      </Sheet>
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  sub: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", color: "rgba(255,220,190,0.8)" },
  b: { fontFamily: fonts.sansHeavy, color: c.pearl },
  gap: { marginTop: 8 },
  linkRow: { gap: 2 },
  storyA: { fontSize: 17, paddingVertical: 6 },
  note: { fontFamily: fonts.sans, fontSize: 12, color: "rgba(229,231,235,0.6)" },
  small: { fontSize: 12, lineHeight: 18 },
  mixBtn: { alignSelf: "flex-start", minHeight: 36, minWidth: 44, justifyContent: "center", paddingLeft: 10 },
  mix: { fontFamily: fonts.sans, fontSize: 15, color: c.pearl, opacity: 0.75, textDecorationLine: "underline" },
  row: { gap: 2 },
  fade: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4, marginBottom: 6 },
  flex: { flex: 1 },
}));
