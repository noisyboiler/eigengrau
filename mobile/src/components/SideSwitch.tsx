import { Text } from "react-native";
import { makeStyles } from "@/src/theme";
import { Press, TITLE } from "./ui";

// Round 229: always on screen, never fades. At night "morning modes"; in daylight "sleep", dark with a soft light halo
export const SideSwitch = ({ morning, onPress }: { morning: boolean; onPress: () => void }) => {
  const st = useStyles();
  return (
    <Press style={st.btn} onPress={onPress} hitSlop={10} testID={morning ? "morning-sleep-button" : "safety-stop-button"}
      label={morning ? "sleepless modes: fade back to the sleepless side" : "morning modes: fade gently into good morning"}>
      {morning && (
        <>
          {/* a soft light halo behind the dark letters, readable on bright and dim morning skies alike */}
          <Text numberOfLines={1} style={[st.text, st.halo, st.haloWide]} aria-hidden>sleepless modes</Text>
          <Text numberOfLines={1} style={[st.text, st.halo]} aria-hidden>sleepless modes</Text>
        </>
      )}
      <Text numberOfLines={1} style={[st.text, morning && st.day]}>{morning ? "sleepless modes" : "morning modes"}</Text>
    </Press>
  );
};

const useStyles = makeStyles(() => ({
  btn: { paddingVertical: 10, paddingHorizontal: 4, minHeight: 34, justifyContent: "center" },
  text: { ...TITLE },
  day: { color: "rgba(28,16,8,0.92)", textShadowColor: "rgba(255,244,228,0.95)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 3 },
  halo: { position: "absolute", left: 4, top: 10, color: "rgba(255,240,222,0.9)", textShadowColor: "rgba(255,236,210,0.95)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 },
  haloWide: { textShadowRadius: 14, textShadowColor: "rgba(255,236,210,0.8)" },
}));
