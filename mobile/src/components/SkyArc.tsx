import { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { makeStyles } from "@/src/theme";
import { SYNODIC, arcPlace } from "@/src/hooks/useSky";

// SkyArc.js (Round 260): a faint arc between the two MODES links with the real sun by day or the moon by night
const MoonFace = ({ age, lit }: { age: number; lit: number }) => {
  const waxing = age < SYNODIC / 2, r = 50, rx = r * Math.abs(1 - 2 * lit), gibbous = lit > 0.5;
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r} A ${rx} ${r} 0 0 ${waxing === gibbous ? 1 : 0} 0 ${-r} Z`;
  return (
    <Svg width="100%" height="100%" viewBox="-60 -60 120 120">
      <Circle r={r} fill="rgba(200,205,225,0.18)" />
      <Path d={d} fill="rgba(236,238,246,0.95)" />
    </Svg>
  );
};

export const SkyArc = ({ moon, width, top, bright }: { moon: { age: number; lit: number; name: string }; width: number; top: number; bright: boolean }) => {
  const st = useStyles();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const H = 22;
  const sun = arcPlace(now);
  const isMoon = !sun.up;
  const at = isMoon ? arcPlace(now, (moon.age / SYNODIC) * 86400000) : sun;
  const g = 4 * at.f * (1 - at.f);
  const size = isMoon ? 12 : 10;
  const label = isMoon ? `the ${moon.name}, ${at.up ? "in the sky now" : "below the horizon"}` : "the sun, in the sky now";
  return (
    <View pointerEvents="none" style={[st.arc, { top, width, height: H }]} testID="sky-arc" accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={width} height={H} style={st.line}>
        <Path d={`M 0 ${H} Q ${width / 2} ${-H} ${width} ${H}`} fill="none" stroke={bright ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.13)"} strokeWidth={1} strokeDasharray="2 6" />
      </Svg>
      <View testID={isMoon ? "sky-moon" : "sky-sun"} style={[isMoon ? st.moon : st.sun, !at.up && st.down,
        { width: size, height: size, left: at.f * width - size / 2, top: (1 - g) * H - size / 2 }]}>
        {isMoon && <MoonFace age={moon.age} lit={moon.lit} />}
      </View>
    </View>
  );
};

const useStyles = makeStyles(() => ({
  arc: { position: "absolute", alignSelf: "center" },
  line: { position: "absolute", left: 0, top: 0 },
  sun: { position: "absolute", borderRadius: 999, backgroundColor: "#ffe3ad", opacity: 0.85, shadowColor: "#ffc46e", shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  moon: { position: "absolute", opacity: 0.7 },
  down: { opacity: 0.3 },
}));
