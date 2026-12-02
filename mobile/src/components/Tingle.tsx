import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { makeStyles } from "@/src/theme";
import { Press } from "./ui";

// Round 232: options shown by tingle use text at 78% of their normal size
export const TINGLE = 0.78;

// like CSS zoom: lays the children out wider, then shrinks them to fit `width` with no gap left below
export const Zoom = ({ k, width, children }: { k: number; width: number; children: ReactNode }) => {
  const [h, setH] = useState(0);
  if (k === 1) return <>{children}</>;
  const inner = width / k;
  return (
    <View style={{ width, height: h ? h * k : undefined }}>
      <View onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={{ width: inner, transform: [{ translateX: -(inner - width) / 2 }, { translateY: -(h - h * k) / 2 }, { scale: k }] }}>
        {children}
      </View>
    </View>
  );
};

// a small orange "tingle" at the bottom centre, between "sleep" and "wake"
export const TingleButton = ({ on, onPress }: { on: boolean; onPress: () => void }) => {
  const st = useStyles();
  return (
    <Press style={[st.btn, on && st.on]} onPress={onPress} testID="tingle-button" hitSlop={8}
      label={on ? "Hide all options" : "tingle: show every option from both sides"}>
      <Text style={[st.text, on && st.textOn]}>tingle</Text>
    </Press>
  );
};

// Round 239: "spangle" sits next to tingle, same style, and goes straight to Eyelid Hallucinations
export const SpangleButton = ({ on, onPress }: { on: boolean; onPress: () => void }) => {
  const st = useStyles();
  return (
    <Press style={[st.btn, on && st.on]} onPress={onPress} testID="spangle-button" hitSlop={8} label="spangle: go to Eyelid Hallucinations">
      <Text style={[st.text, on && st.textOn]}>spangle</Text>
    </Press>
  );
};

const useStyles = makeStyles((c) => ({
  btn: { paddingVertical: 6, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, borderColor: "rgba(232,137,74,0.35)", backgroundColor: "rgba(14,10,16,0.45)", minHeight: 30, justifyContent: "center" },
  on: { backgroundColor: "rgba(232,137,74,0.85)", borderColor: "transparent" },
  text: { fontFamily: "Mulish_400Regular", fontSize: 11.5, letterSpacing: 2.3, color: "rgba(240,178,122,0.9)" },
  textOn: { color: "#1a0f08" },
}));
