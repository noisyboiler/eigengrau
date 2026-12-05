import { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { makeStyles } from "@/src/theme";
import { SYNODIC, askLocation, dialPlace } from "@/src/hooks/useSky";

// moon.js face; `lit` is pushed towards a full disc as it morphs into the sun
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

// Round 268: the sky arc is a sundial between the two MODES links, placed by the real time in the device's timezone
export const SkyArc = ({ moon, width, top, bright }: { moon: { age: number; lit: number; name: string }; width: number; top: number; bright: boolean }) => {
  const st = useStyles();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { askLocation(() => setNow(Date.now())); }, []);
  const p = dialPlace(now);
  // a soft change over minutes: tick every 2 s while morphing, once a minute otherwise
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), p.morphing ? 2000 : 60000);
    return () => clearTimeout(id);
  }, [now, p.morphing]);
  const H = 22, sun = p.sun, size = 12 - 2 * sun;
  const lit = moon.lit + (1 - moon.lit) * sun;
  const label = sun >= 0.5 ? `the sun, ${p.day ? "crossing from sunrise to sunset" : "setting"}` : `the ${moon.name}, crossing the night towards sunrise`;
  return (
    <View pointerEvents="none" style={[st.arc, { top, width, height: H }]} testID="sky-arc" accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={width} height={H} style={st.line}>
        <Path d={`M 0 ${H} Q ${width / 2} ${-H} ${width} ${H}`} fill="none" stroke={bright ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.13)"} strokeWidth={1} strokeDasharray="2 6" />
      </Svg>
      <View testID={sun >= 0.5 ? "sky-sun" : "sky-moon"} style={[st.body, { width: size, height: size, left: p.x * width - size / 2, top: (1 - p.y) * H - size / 2 }]}>
        {sun < 1 && <View style={[st.fill, { opacity: 0.7 * (1 - sun) }]}><MoonFace age={moon.age} lit={lit} /></View>}
        {sun > 0 && <View style={[st.fill, st.sun, { opacity: 0.85 * sun, shadowOpacity: 0.5 * sun }]} />}
      </View>
    </View>
  );
};

const useStyles = makeStyles(() => ({
  arc: { position: "absolute", alignSelf: "center" },
  line: { position: "absolute", left: 0, top: 0 },
  body: { position: "absolute" },
  fill: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  sun: { borderRadius: 999, backgroundColor: "#ffe3ad", shadowColor: "#ffc46e", shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
}));
