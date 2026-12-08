import { type ReactNode, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { ACID_MODES, EFFECTS, nameOf } from "@/src/data";
import { fonts, makeStyles } from "@/src/theme";
import { Press } from "./ui";
import { useBeatOn } from "./Sides";
import { engine } from "@/src/audio/engine";

const nd = Platform.OS !== "web";
const useStill = () => {
  const [still, setStill] = useState<boolean | null>(null);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => setStill(false));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => sub.remove();
  }, []);
  return still;
};

// Round 306 (website .stage.is-override): while override is on, everything it wraps fades away (0.8 s) and can't be
// tapped or reached by a screen reader; it comes back the same way
export const Hush = ({ on, children }: { on: boolean; children: ReactNode }) => {
  const a = useRef(new Animated.Value(on ? 0 : 1)).current;
  useEffect(() => { Animated.timing(a, { toValue: on ? 0 : 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: nd }).start(); }, [on, a]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: a }]} pointerEvents={on ? "none" : "box-none"}
      accessibilityElementsHidden={on} importantForAccessibility={on ? "no-hide-descendants" : "auto"} aria-hidden={on}>
      {children}
    </Animated.View>
  );
};

// Round 306 (website ModeList OverrideScreen): only the secret modes, in the middle; a faint "override" at the bottom
// glows slowly (one breath every 5 s, steady with reduced motion). Tapping it, or anywhere outside the list, brings everything back
export const OverrideScreen = ({ activeId, bottom, onSelect, onClose }: { activeId: string; bottom: number; onSelect: (i: number) => void; onClose: () => void }) => {
  const st = useStyles();
  const still = useStill();
  const beat = useBeatOn();
  const enter = useRef(new Animated.Value(0)).current;
  const g = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still === null) return;
    if (still) { enter.setValue(1); g.setValue(0.7); return; }
    Animated.timing(enter, { toValue: 1, duration: 1200, easing: Easing.out(Easing.ease), useNativeDriver: nd }).start();
    let live = true, run: Animated.CompositeAnimation | null = null;
    const swell = (to: number) => Animated.timing(g, { toValue: to, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: nd });
    const breathe = () => { if (!live) return; run = Animated.sequence([swell(1), swell(0.2)]); run.start(({ finished }) => { if (finished) breathe(); }); };
    breathe();
    return () => { live = false; run?.stop(); };
  }, [still, enter, g]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]} testID="override-screen" accessibilityViewIsModal>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} testID="override-backdrop" accessible={false} importantForAccessibility="no" />
      <View style={st.center} pointerEvents="box-none">
        <View style={st.list} testID="override-list" accessibilityLabel="secret modes">
          <Text style={st.title} accessibilityElementsHidden importantForAccessibility="no">secret modes</Text>
          {ACID_MODES.map((id) => {
            const i = EFFECTS.findIndex((e) => e.id === id), on = activeId === id;
            return (
              <Press key={id} style={st.item} onPress={() => onSelect(i)} testID={`override-item-${id}`} label={`${nameOf(id)}, secret mode${on ? ", playing" : ""}`}>
                <View style={[st.dot, on && st.dotOn]} />
                <Text style={[st.itemText, on && st.itemOn]}>{nameOf(id)}</Text>
              </Press>
            );
          })}
          {/* Round 310: the secret beat sits with Mayday */}
          <Press style={st.item} onPress={() => engine.toggleBeat()} testID="override-beat-item" label={beat ? "beats is on: tap to fade the trip-hop beat out" : "beats: slowly bring in the trip-hop beat"}>
            <View style={[st.dot, beat && st.dotOn]} />
            <Text style={[st.itemText, beat && st.itemOn]}>beats</Text>
          </Press>
        </View>
      </View>
      <View style={[st.offWrap, { bottom }]} pointerEvents="box-none">
        <Press style={st.off} onPress={onClose} testID="override-off-button" label="override is on: only the secret modes show. tap to bring everything back.">
          <Text style={st.offText}>override</Text>
          <Animated.Text pointerEvents="none" style={[st.offText, st.offGlow, { opacity: g }]} testID="override-off-glow"
            accessibilityElementsHidden importantForAccessibility="no">override</Animated.Text>
        </Press>
      </View>
    </Animated.View>
  );
};

const useStyles = makeStyles(() => ({
  center: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  list: { alignItems: "center", gap: 8 },
  title: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 3.5, textTransform: "uppercase", color: "rgba(253,230,138,0.55)", marginBottom: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingVertical: 8, paddingHorizontal: 16 },
  dot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: "rgba(253,230,138,0.6)" },
  dotOn: { backgroundColor: "#fff4d6", borderColor: "#fff4d6" },
  itemText: { fontFamily: fonts.serifRegular, fontSize: 21, letterSpacing: 2.4, color: "rgba(253,230,138,0.9)" },
  itemOn: { color: "#fff4d6", textShadowColor: "rgba(253,230,138,0.45)", textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  offWrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  off: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 18, justifyContent: "center", alignItems: "center" },
  offText: { fontFamily: fonts.sans, fontSize: 11, letterSpacing: 3.3, textTransform: "uppercase", color: "rgba(255,244,214,0.45)" },
  offGlow: { position: "absolute", color: "rgba(255,244,214,0.7)", textShadowColor: "rgba(253,230,138,0.6)", textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
}));
