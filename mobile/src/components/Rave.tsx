import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";

// Round 321 (website App.css .rave-layer / .rave-flash): the acid rave's flashing overlay, ported from the website.
// A repeating conic of magenta / green / cyan / yellow (20 degree wedges from 12 o'clock) with a soft white centre, blended
// with "screen" over the visual. Safety (at or below 3 flashes a second), the website's own timings:
//   bright flash: opacity 0.9 for half of each 0.8 s, 0.08 for the other half = 1.25 a second (reduced motion: 3 s, 0.33 a second)
//   colour steps: hue-rotate in 9 steps of 40 degrees over 3.6 s = 2.5 a second (reduced motion: 4.5 s, 2 a second)
//   the layer holds for 85% of 8 s, then eases out
export const RAVE = { pulse: 0.8, spin: 3.6, pulseStill: 3, spinStill: 4.5, steps: 9, life: 8 };
const COLOURS: [number, number, number][] = [[255, 0, 255], [57, 255, 20], [0, 229, 255], [255, 242, 0]];

// the CSS filter hue-rotate matrix, so every step matches the website's colours
const hueRotate = ([r, g, b]: [number, number, number], deg: number) => {
  const a = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  const m = [
    [0.213 + 0.787 * a - 0.213 * s, 0.715 - 0.715 * a - 0.715 * s, 0.072 - 0.072 * a + 0.928 * s],
    [0.213 - 0.213 * a + 0.143 * s, 0.715 + 0.285 * a + 0.14 * s, 0.072 - 0.072 * a - 0.283 * s],
    [0.213 - 0.213 * a - 0.787 * s, 0.715 - 0.715 * a + 0.715 * s, 0.072 + 0.928 * a + 0.072 * s],
  ];
  const c = m.map((row) => Math.round(Math.max(0, Math.min(255, row[0] * r + row[1] * g + row[2] * b))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const PALETTES = Array.from({ length: RAVE.steps }, (_, k) => COLOURS.map((c) => hueRotate(c, (360 / RAVE.steps) * k)));

const useStill = () => {
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => sub.remove();
  }, []);
  return still;
};

const Wedges = ({ w, h, step }: { w: number; h: number; step: number }) => {
  const cx = w / 2, cy = h / 2, r = Math.hypot(cx, cy) + 2;
  const p = (deg: number) => `${(cx + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)},${(cy - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
  const pal = PALETTES[step];
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="rave-white" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.4} />
          <Stop offset="1" stopColor="#fff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {Array.from({ length: 18 }, (_, i) => <Path key={i} d={`M${cx},${cy} L${p(i * 20)} A${r},${r} 0 0 1 ${p(i * 20 + 20)} Z`} fill={pal[i % 4]} />)}
      {/* white glow fading out at 60% of the way to the corners, like radial-gradient(circle, ..., transparent 60%) */}
      <Circle cx={cx} cy={cy} r={0.6 * Math.hypot(cx, cy)} fill="url(#rave-white)" />
    </Svg>
  );
};

export const RaveLayer = () => {
  const { width: w, height: h } = useWindowDimensions();
  const still = useStill();
  const out = useRef(new Animated.Value(1)).current;
  const [frame, setFrame] = useState({ bright: true, step: 0 });
  useEffect(() => {
    Animated.sequence([Animated.delay(RAVE.life * 850), Animated.timing(out, { toValue: 0, duration: RAVE.life * 150, easing: Easing.in(Easing.ease), useNativeDriver: Platform.OS !== "web" })]).start();
  }, [out]);
  useEffect(() => {
    const born = Date.now();
    const pulse = still ? RAVE.pulseStill : RAVE.pulse, spin = still ? RAVE.spinStill : RAVE.spin;
    // re-drawn only when the flash or the colour step changes
    const id = setInterval(() => {
      const t = (Date.now() - born) / 1000;
      const next = { bright: t % pulse < pulse / 2, step: Math.floor(t / (spin / RAVE.steps)) % RAVE.steps };
      setFrame((f) => (f.bright === next.bright && f.step === next.step ? f : next));
    }, 40);
    return () => clearInterval(id);
  }, [still]);
  const { bright, step } = frame;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, st.layer, { opacity: out }]} testID="rave-overlay"
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[StyleSheet.absoluteFill, { opacity: bright ? 0.9 : 0.08 }]} testID="rave-flash" accessibilityHint={`${bright ? "bright" : "dim"} ${step}`}>
        <Wedges w={w} h={h} step={step} />
      </View>
    </Animated.View>
  );
};

const st = StyleSheet.create({ layer: { mixBlendMode: "screen" } });
