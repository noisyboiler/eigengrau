// Round 347 (website moon.js FullMoonGlow): on full-moon nights (the sundial's moon more than 97% lit) the sleepless side
// glows a little silver from the top, fading in over 8 s and then breathing very slowly (1 -> 0.7 -> 1 over 24 s; a single
// fade with reduced motion; never a flash), with a faint "full moon tonight" under the sundial.
import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { fonts } from "@/src/theme";

export const FullMoonGlow = ({ top, width }: { top: number; width: number }) => {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    const go = (to: number, ms: number, then?: () => void) =>
      Animated.timing(o, { toValue: to, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: false }).start(({ finished }) => { if (finished && live) then?.(); });
    const breathe = () => go(0.7, 12000, () => go(1, 12000, breathe));
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) => {
      if (live) go(1, 8000, still ? undefined : breathe);
    });
    return () => { live = false; o.stopAnimation(); };
  }, [o]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: o }]} testID="full-moon-glow">
      <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="fullMoon" cx="50%" cy="0%" rx="80%" ry="60%" fx="50%" fy="0%">
            <Stop offset="0" stopColor="rgb(214,222,240)" stopOpacity={0.1} />
            <Stop offset="0.45" stopColor="rgb(214,222,240)" stopOpacity={0.035} />
            <Stop offset="0.75" stopColor="rgb(214,222,240)" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#fullMoon)" />
      </Svg>
      </View>
      <View style={[s.noteWrap, { top, width }]}>
        <Text style={s.note} testID="full-moon-note">full moon tonight</Text>
      </View>
    </Animated.View>
  );
};

const s = StyleSheet.create({
  noteWrap: { position: "absolute", left: 0, alignItems: "center" },
  note: { fontFamily: fonts.sans, fontSize: 9, letterSpacing: 2.4, color: "rgba(214,222,240,0.5)", textShadowColor: "rgba(214,222,240,0.35)", textShadowRadius: 12 },
});
