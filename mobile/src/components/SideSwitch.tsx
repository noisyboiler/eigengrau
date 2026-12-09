import { Text, View } from "react-native";
import { Bloom } from "./Sides";
import { makeStyles } from "@/src/theme";
import { Press, TITLE } from "./ui";

export type Side = "night" | "morning";

// Round 292: "SLEEPLESS" top left, "WAKENED" top right. Round 290: "AWAKENED MODES" top right. Round 289: "SLEEPLESS MODES" top left. Round 283: "SLEEP MODES" top left and "AWAKE MODES" top right (were "MODES"). Round 237: "SLEEPLESS MODES" top left and "MORNING MODES" top right, always on screen, never fading.
// Correction: both look exactly the same (slim white), and tapping one shows that side's options.
const Link = ({ label, name, open, bright, onPress, onLongPress, testID, onWidth, a11y, dim, amber }: { label: string; name: string; open: boolean; bright: boolean; onPress: () => void; onLongPress?: () => void; testID: string; onWidth?: (w: number) => void; a11y?: string; dim?: boolean; amber?: boolean }) => {
  const st = useStyles();
  return (
    <Press style={st.btn} onPress={onPress} onLongPress={onLongPress} hitSlop={10} testID={testID}
      label={a11y ?? (open ? `${name}: hide the options` : `${name}: show the options`)}>
      <Text numberOfLines={1} style={[st.text, bright && st.soft, dim && st.dim, amber && st.amber]} testID={`${testID}-text`} onLayout={(e) => onWidth?.(e.nativeEvent.layout.width)}>{label}</Text>
      {open && <View testID={`${testID}-open`} />}
    </Press>
  );
};

// Round 295: onEnds reports how far each label's middle sits from its screen edge, so the sundial can reach just above them
// Round 298: the side the sky has closed: by day "sleepless" is dimmed; at night the morning link is a soft amber "sunrise".
// Round 323: the morning link reads "sunrise" at all times (was "wakened" while open); only its colour shows whether it is closed
// Tapping either shows that side's modes faded (peek)
export const SideLinks = ({ open, bright, onTap, onLongSleepless, top, onEnds, closed, peek, bloom }: { open: Side | null; bright: boolean; onTap: (s: Side) => void; onLongSleepless?: () => void; top: number; onEnds?: (side: "l" | "r", d: number) => void; closed?: Side | null; peek?: boolean; bloom?: number }) => {
  const st = useStyles();
  return (
    <>
      <View style={[st.wrap, st.left, { top }]} pointerEvents="box-none" testID="side-switch-sleepless">
        <Link label="sleepless" name="sleepless" open={closed === "night" ? !!peek : open === "night"} bright={bright} onPress={() => onTap("night")} onLongPress={onLongSleepless} testID="side-link-sleepless" onWidth={(w) => onEnds?.("l", 12 + 4 + w / 2)}
          dim={closed === "night"} a11y={closed === "night" ? `sleepless: the sleepless modes rest in daylight; ${peek ? "hide them" : "show them faded"}` : undefined} />
      </View>
      <View style={[st.wrap, st.right, { top }]} pointerEvents="box-none" testID="side-switch">
        {closed === "morning"
          ? <Link label="sunrise" name="sunrise" open={!!peek} bright={bright} onPress={() => onTap("morning")} testID="sunrise-button" onWidth={(w) => onEnds?.("r", 12 + 4 + w / 2)}
              amber a11y={`sunrise: the sunrise modes open an hour before sunrise; ${peek ? "hide them" : "show them faded"}`} />
          : <Bloom at={bloom} from={0.45}><Link label="sunrise" name="sunrise" open={open === "morning" || !!peek} bright={bright} onPress={() => onTap("morning")} testID="side-link-morning" onWidth={(w) => onEnds?.("r", 12 + 4 + w / 2)} /></Bloom>}
      </View>
    </>
  );
};

const useStyles = makeStyles(() => ({
  wrap: { position: "absolute" },
  left: { left: 12 },
  right: { right: 12 },
  btn: { paddingVertical: 10, paddingHorizontal: 4, minHeight: 34, justifyContent: "center" },
  text: { ...TITLE, color: "rgba(255,255,255,0.92)", fontWeight: "300" as const },
  // bright morning skies: still white, with only a very soft shadow
  dim: { opacity: 0.45 },
  amber: { color: "rgba(253,214,150,0.92)" },
  soft: { textShadowColor: "rgba(60,30,10,0.4)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
}));
