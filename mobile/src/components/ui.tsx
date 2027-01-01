import { type ReactNode, useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { colors, fonts, makeStyles } from "@/src/theme";
import { useUiScale } from "@/src/hooks/useUiScale";

type FeatherName = keyof typeof Feather.glyphMap;

// Round 229: the one title style for "sleepless modes" and "morning modes", as list titles and as the side switch
export const TITLE = { fontFamily: fonts.sans, fontSize: 10, fontWeight: "400" as const, fontStyle: "normal" as const, letterSpacing: 3, lineHeight: 14, textTransform: "uppercase" as const, color: colors.mist };

// a soft press: everything shrinks a touch under the thumb
export const Press = ({ children, style, onPress, testID, disabled, onLongPress, hitSlop = 6, label, selected }:
  { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; testID?: string; disabled?: boolean; onLongPress?: () => void; hitSlop?: number; label?: string; selected?: boolean }) => {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(s, { toValue: v, useNativeDriver: Platform.OS !== "web", speed: 40, bounciness: 6 }).start();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={700} disabled={disabled} testID={testID} hitSlop={hitSlop} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }} onPressIn={() => to(0.95)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }, disabled && { opacity: 0.35 }]}>{children}</Animated.View>
    </Pressable>
  );
};

// AudioToggle.js: a quiet pill with a little light that glows gold when on
export const Chip = ({ on, onPress, icon, label, testID, disabled, onLongPress }: { on: boolean; onPress: () => void; icon: FeatherName; label: string; testID: string; disabled?: boolean; onLongPress?: () => void }) => {
  const st = useStyles();
  return (
    <Press style={[st.chip, on && st.chipOn]} onPress={onPress} onLongPress={onLongPress} disabled={disabled} testID={testID} label={label}>
      <View style={[st.led, on && st.ledOn]} />
      <Feather name={icon} size={13} color={on ? colors.surface : colors.mist} />
      <Text style={[st.chipText, on && st.chipTextOn]} testID={`${testID}-state`}>{label}</Text>
    </Press>
  );
};

// while on, the glow softly swells and fades like a slow resting heartbeat: one beat every 1.4 s, very faint, never a flash
const Heartbeat = () => {
  const st = useStyles();
  const o = useRef(new Animated.Value(0.03)).current;
  useEffect(() => {
    const nd = Platform.OS !== "web";
    const beat = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 0.14, duration: 450, easing: Easing.out(Easing.sin), useNativeDriver: nd }),
      Animated.timing(o, { toValue: 0.03, duration: 950, easing: Easing.inOut(Easing.sin), useNativeDriver: nd }),
    ]));
    beat.start();
    return () => beat.stop();
  }, [o]);
  return <Animated.View pointerEvents="none" style={[st.beat, { opacity: o }]} testID="keep-heartbeat" />;
};

// the red-tinted pill used by "morning modes", "night", full screen and mute
export const Pill = ({ label, onPress, testID, icon, active }: { label: string; onPress: () => void; testID: string; icon?: FeatherName; active?: boolean }) => {
  const st = useStyles();
  return (
    <Press style={[st.pill, active && st.pillActive]} onPress={onPress} testID={testID} label={label}>
      {active && <Heartbeat />}
      {icon && <Feather name={icon} size={12} color={colors.pillText} />}
      <Text style={st.pillText}>{label}</Text>
    </Press>
  );
};

// pace: ms per half breath (Round 313 activate secrets: 2500, one breath every 5 s)
// secret (Round 324): a gold secret item; when active its pill keeps the dark, readable ink (website .ml-secret[data-active])
// Round 357: soft = when on, no gold pill; the word turns a steady soft gold with a lit dot (website .mute-link)
export const ModeItem = ({ label, active, onPress, testID, big, color, a11y, glow, beat, pace, glowId, secret, soft }: { label: string; active: boolean; onPress: () => void; testID: string; big?: number; color?: string; a11y?: string; glow?: boolean; beat?: boolean; pace?: number; glowId?: string; secret?: boolean; soft?: boolean }) => {
  const st = useStyles();
  const pill = active && !soft;
  const text = <Text style={[st.itemText, big ? { fontSize: big, lineHeight: Math.round(big * 1.25) } : null, color ? { color } : null, pill && st.itemTextOn, pill && color && !secret ? { color: colors.sleepOrangeActive } : null, active && soft && st.softOn]}>{label}</Text>;
  return (
    <Press style={[st.item, pill && st.itemOn]} onPress={onPress} testID={testID} label={a11y ?? label} selected={soft ? active : undefined}>
      {active && beat && <Heartbeat />}
      <View style={[st.dot, pill && st.dotOn, active && soft && st.softDot]} testID={`${testID}-dot`} />
      {glow ? (
        <View>
          {text}
          <BreathGlow on={active} label={label} big={big} pace={pace} testID={glowId} />
        </View>
      ) : text}
    </Press>
  );
};

// Round 258: "wait"'s glow rises over 3.5 s as the sound fades out, breathes gently (7 s a breath) while on,
// and eases away over 3.5 s as the sound returns; steady when the device asks to reduce motion. Never a flash.
const BreathGlow = ({ on, label, big, pace = 3500, testID = "wait-glow" }: { on: boolean; label: string; big?: number; pace?: number; testID?: string }) => {
  const st = useStyles();
  const nd = Platform.OS !== "web";
  const lift = useRef(new Animated.Value(on ? 1 : 0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(lift, { toValue: on ? 1 : 0, duration: 3500, easing: Easing.inOut(Easing.ease), useNativeDriver: nd }).start();
  }, [on, lift, nd]);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    const run = (still: boolean) => {
      loop?.stop();
      breath.setValue(0);
      if (still) return;
      loop = Animated.loop(Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: pace, easing: Easing.inOut(Easing.sin), useNativeDriver: nd }),
        Animated.timing(breath, { toValue: 0, duration: pace, easing: Easing.inOut(Easing.sin), useNativeDriver: nd }),
      ]));
      loop.start();
    };
    AccessibilityInfo.isReduceMotionEnabled().then(run).catch(() => run(false));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", run);
    return () => { loop?.stop(); sub.remove(); };
  }, [breath, nd, pace]);
  // like the website: the breath dims the glow to just over half and back
  const opacity = Animated.multiply(lift, breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.57] }));
  return (
    <Animated.Text pointerEvents="none" testID={testID} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[st.itemText, st.glowText, big ? { fontSize: big, lineHeight: Math.round(big * 1.25) } : null, { opacity }]}>{label}</Animated.Text>
  );
};

export const Btn = ({ label, onPress, testID, soft, disabled }: { label: string; onPress: () => void; testID: string; soft?: boolean; disabled?: boolean }) => {
  const st = useStyles();
  return (
    <Press style={[st.btn, soft && st.btnSoft]} onPress={onPress} testID={testID} disabled={disabled} label={label}>
      <Text style={[st.btnText, soft && st.btnSoftText]}>{label}</Text>
    </Press>
  );
};

export const LinkText = ({ label, url, testID, style, a11y }: { label: string; url: string; testID: string; style?: any; a11y?: string }) => {
  const st = useStyles();
  return <Text style={[st.link, style]} onPress={() => Linking.openURL(url)} testID={testID} suppressHighlighting
    accessibilityRole="link" accessibilityLabel={a11y} accessibilityHint={a11y ? "opens in your browser" : undefined}>{label}</Text>;
};

export const Range = ({ value, min, max, step, onChange, testID }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; testID: string }) => (
  <Slider testID={testID} style={{ width: "100%", height: 36 }} minimumValue={min} maximumValue={max} step={step} value={value}
    onValueChange={(v: number) => onChange(Math.round(v / step) * step)} minimumTrackTintColor={colors.gold} maximumTrackTintColor="rgba(201,184,255,0.25)" thumbTintColor={colors.gold} />
);

// Legal-style panel: dark glass, a close cross, scrolls when long
export const Sheet = ({ open, onClose, title, children, testID }: { open: boolean; onClose: () => void; title: string; children: ReactNode; testID: string }) => {
  const st = useStyles();
  // iPad: a readable column, drawn at the same scale as the rest of the controls (phones unchanged)
  const ui = useUiScale();
  const big = ui.s > 1 ? { width: Math.min(ui.w - 32, 540), maxHeight: (ui.height * 0.86) / ui.s, alignSelf: "center" as const, transform: [{ scale: ui.s }] } : null;
  // iPhone SE size (under 360 wide): a little less margin and padding, so wide rows such as the alarm's time steppers fit
  const slim = ui.s <= 1 && ui.w < 360;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={[st.backdrop, slim && st.backdropSlim]}>
        <Pressable style={StyleOverlay} onPress={onClose} testID={`${testID}-backdrop`} />
        <View style={[st.panel, big]} testID={testID}>
          {/* the corner position sits on a wrapper, so the button itself is 40 x 40 there (iOS only delivers taps inside a view's own bounds) */}
          <View style={st.close}>
            <Press style={st.closeBtn} onPress={onClose} testID={`${testID}-close-button`} label="Close" hitSlop={10}>
              <Feather name="x" size={18} color={colors.onSurfaceSecondary} />
            </Press>
          </View>
          <ScrollView contentContainerStyle={[st.panelBody, slim && st.panelBodySlim]} keyboardShouldPersistTaps="handled">
            {/* the title keeps clear of the close cross (long titles such as "set a gentle wakeup alarm" wrap rather than run under it) */}
            <Text style={[st.h2, slim && st.h2Slim]} testID={`${testID}-title`}>{title}</Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
const StyleOverlay = { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 };

export const P = ({ children, style, testID }: { children: ReactNode; style?: any; testID?: string }) => {
  const st = useStyles();
  return <Text style={[st.p, style]} testID={testID}>{children}</Text>;
};

const useStyles = makeStyles((c) => ({
  chip: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 34, paddingVertical: 7, paddingLeft: 10, paddingRight: 12, borderRadius: 999, backgroundColor: c.surfaceTertiary, borderWidth: 1, borderColor: c.border, alignSelf: "flex-start" },
  chipOn: { backgroundColor: c.gold, borderColor: c.gold, shadowColor: c.gold, shadowOpacity: 0.5, shadowRadius: 11 },
  led: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: c.mist },
  ledOn: { backgroundColor: c.surface, borderColor: c.surface },
  chipText: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: c.mist },
  chipTextOn: { color: c.surface },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, backgroundColor: c.pillBg, borderWidth: 1, borderColor: c.pillBorder, opacity: 0.85 },
  // "wait"'s breathing glow: a glowing copy of the word laid over it
  glowText: { position: "absolute", left: 0, top: 0, color: "#f08a3c", textShadowColor: "rgba(240,138,60,0.85)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 },
  beat: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 999, backgroundColor: "#ffe7a3" },
  // full screen on: "fulfill" keeps its words and lights gently
  pillActive: { opacity: 1, borderColor: "rgba(255,231,163,0.55)", shadowColor: "#ffe7a3", shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  pillText: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.4, color: c.pillText },
  item: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 5, paddingLeft: 10, paddingRight: 13, borderRadius: 999, alignSelf: "flex-start", minHeight: 32 },
  itemOn: { backgroundColor: c.gold, shadowColor: c.gold, shadowOpacity: 0.35, shadowRadius: 9 },
  dot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: "rgba(201,184,255,0.5)" },
  dotOn: { backgroundColor: c.surface, borderColor: c.surface },
  // Round 226: one list style for both sides, so sleepless and morning modes read exactly alike
  itemText: { fontFamily: fonts.serifRegular, fontSize: 17, fontWeight: "400", fontStyle: "normal", letterSpacing: 0, lineHeight: 22, color: "rgba(244,239,255,0.7)", flexShrink: 1 },
  itemTextOn: { color: c.surface },
  softOn: { color: "#fde68a", textShadowColor: "rgba(253,230,138,0.45)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } },
  softDot: { backgroundColor: "#fde68a", borderColor: "#fde68a", shadowColor: "#fde68a", shadowOpacity: 0.7, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  btn: { alignSelf: "flex-start", paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, backgroundColor: c.amber, borderWidth: 1, borderColor: c.amber, minHeight: 40, justifyContent: "center" },
  btnSoft: { backgroundColor: "transparent", borderColor: "rgba(253,230,138,0.4)" },
  btnText: { fontFamily: fonts.sansBold, fontSize: 13, color: c.surface },
  btnSoftText: { color: c.amber },
  link: { fontFamily: fonts.sans, fontSize: 12, color: c.link, textDecorationLine: "underline" },
  backdrop: { flex: 1, backgroundColor: c.backdrop, justifyContent: "center", padding: 16 },
  panel: { maxHeight: "86%", borderRadius: 16, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.divider, overflow: "hidden" },
  panelBody: { padding: 24, paddingTop: 22, gap: 10 },
  backdropSlim: { paddingHorizontal: 8 },
  panelBodySlim: { paddingHorizontal: 16 },
  close: { position: "absolute", right: 10, top: 10, zIndex: 2, width: 44, height: 44 },
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  h2: { fontFamily: fonts.sansBold, fontSize: 16, letterSpacing: 1.2, color: c.amber, marginBottom: 4, paddingRight: 32 },
  h2Slim: { fontSize: 15, letterSpacing: 0.8, paddingRight: 40 },
  p: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, color: c.onSurfaceSecondary },
}));
