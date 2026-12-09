import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { fonts, makeStyles } from "@/src/theme";
import { SYNODIC, askLocation, dialPlace, noonAltitude, onPlace } from "@/src/hooks/useSky";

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

// Round 305 (website App.css): a soft, steady glow around the sun and moon, a radial fade that only follows the sky (never flashes)
const Glow = ({ id, r, c, stops, opacity }: { id: string; r: number; c: number; stops: [number, string, number][]; opacity: number }) => (
  <Svg pointerEvents="none" width={2 * r} height={2 * r} style={{ position: "absolute", left: c - r, top: c - r, opacity }} testID={`${id}-glow`}>
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        {stops.map(([o, col, a]) => <Stop key={o} offset={o} stopColor={col} stopOpacity={a} />)}
      </RadialGradient>
    </Defs>
    <Circle cx={r} cy={r} r={r} fill={`url(#${id})`} />
  </Svg>
);

// SkyArc.js (Round 294): "3h 12m"; the arc warms grey -> soft amber over the 90 min before sunrise, cools over the hour before sunset
const span = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const arcStroke = (w: number) => `rgba(255,${Math.round(255 - 59 * w)},${Math.round(255 - 135 * w)},${(0.13 + 0.2 * w).toFixed(3)})`;
const pad = (n: number) => String(n).padStart(2, "0");
const clock = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

type Moon = { age: number; lit: number; name: string };
// Round 268 sundial; Round 295 (website Rounds 294-295): wide arc between the labels, tap for the time, night trail, dawn colour, seasonal height
// Round 305: a bigger arc. Its ends stay at `base` (just above the top labels' middles); it rises higher (30 px on phones, 36 on iPad)
// Round 311: secret / onSecret: a long press on the arc, sun or moon shows (or hides) the secret modes; screen readers get the same as an action
export const SkyArc = ({ moon, left, right, base, bright, secret, renew, onSecret }: { moon: Moon; left: number; right: number; base: number; bright: boolean; secret?: boolean; renew?: boolean; onSecret?: () => void }) => {
  const st = useStyles();
  const { width: sw } = useWindowDimensions();
  const [now, setNow] = useState(() => Date.now());
  const [W, setW] = useState(0);
  useEffect(() => { askLocation(() => setNow(Date.now())); return onPlace(() => setNow(Date.now())); }, []);
  const p = dialPlace(now);
  // a soft change over minutes: tick every 2 s while morphing, once a minute otherwise
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), p.morphing ? 2000 : 60000);
    return () => clearTimeout(id);
  }, [now, p.morphing]);
  // Round 299: about 1.5x larger: the moon 18 px, the sun 15 px (phase drawing and halo scale with them)
  const H = sw > 640 ? 36 : 30, top = Math.max(12, base - H), sun = p.sun, size = 18 - 3 * sun;
  // higher in summer, lower in winter, from today's real noon sun height (location if allowed, else the timezone);
  // Round 305: even winter's low sun has more sky to travel
  const hf = Math.max(0.6, Math.min(1, 0.6 + 0.4 * Math.sin((Math.max(0, noonAltitude(now)) * Math.PI) / 180)));
  const bx = p.x * W, by = (1 - p.y * hf) * H;
  const warm = p.day ? clamp01((p.set - now) / 3600000) : clamp01(1 - (p.rise - now) / 5400000);
  const lit = moon.lit + (1 - moon.lit) * sun;
  const full = clamp01((moon.lit - 0.85) / 0.15);
  // the sun's halo warms towards the horizon (website --low)
  const low = 1 - Math.min(1, p.y * 1.6), c = size / 2;
  const t = p.x;
  const trail = `M 0 ${H} Q ${(W * t) / 2} ${H - 2 * hf * H * t} ${bx} ${by}`;
  const toGo = p.day ? `sunset in ${span(p.set - now)}` : `sunrise in ${span(p.rise - now)}`;
  const label = p.day ? "sundial: the sun, travelling from sunrise on the right to sunset on the left" : `sundial: the ${moon.name}, travelling from sunset on the left to sunrise on the right`;
  return (
    <View pointerEvents="box-none" style={[st.arc, { top, left, right, height: H }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}
      testID="sky-arc" accessibilityLabel={label}>
      {W > 0 && (
        <>
          {/* the arc's own strip: only a long press does anything here (a short tap is just the sky) */}
          <Pressable style={st.strip} onLongPress={onSecret} delayLongPress={600} testID="sky-arc-press" accessible={false} importantForAccessibility="no" />
          <Svg width={W} height={H} style={st.line} pointerEvents="none">
            <Path d={`M 0 ${H} Q ${W / 2} ${H - 2 * hf * H} ${W} ${H}`} fill="none" stroke={bright ? "rgba(255,255,255,0.35)" : arcStroke(warm)} strokeWidth={1} strokeDasharray="2 6" />
            {/* the night so far: a faint glowing trail behind the moon */}
            {!p.day && (
              <>
                <Path d={trail} fill="none" stroke="rgba(210,220,255,0.12)" strokeWidth={4} strokeLinecap="round" opacity={1 - sun} />
                <Path d={trail} fill="none" stroke="rgba(222,228,250,0.42)" strokeWidth={1.6} strokeLinecap="round" opacity={1 - sun} testID="sky-trail" />
              </>
            )}
          </Svg>
          <View pointerEvents="none" testID={sun >= 0.5 ? "sky-sun" : "sky-moon"} style={[st.body, { width: size, height: size, left: bx - size / 2, top: by - size / 2 }]}>
            {/* Round 296: on full-moon nights (from ~85% lit, strongest at full) a little brighter, with a wider, softer halo;
            it follows the phase only, so it never flashes. Other nights are unchanged */}
        {sun < 1 && <Glow id="sky-moon" r={c + 14 + 10 * full} c={c} opacity={(0.7 + 0.25 * full) * (1 - sun)}
          stops={[[0, "rgb(214,224,255)", 0.14 + 0.12 * full], [0.42, "rgb(214,224,255)", 0.05], [0.7, "rgb(214,224,255)", 0]]} />}
        {sun > 0 && <Glow id="sky-sun" r={c + 18} c={c} opacity={0.85 * sun} stops={[[0, "rgb(255,226,170)", 0.26], [0.4, "rgb(255,206,140)", 0.09], [0.7, "rgb(255,206,140)", 0]]} />}
        {sun > 0 && low > 0 && <Glow id="sky-sun-warm" r={c + 24} c={c} opacity={0.85 * sun * low} stops={[[0, "rgb(255,140,70)", 0.24], [0.42, "rgb(240,110,60)", 0.09], [0.7, "rgb(240,110,60)", 0]]} />}
        {sun < 1 && full > 0 && (
          <View pointerEvents="none" testID="sky-moon-halo" style={[st.halo, { left: -(3 + 4.5 * full), top: -(3 + 4.5 * full), right: -(3 + 4.5 * full), bottom: -(3 + 4.5 * full),
            opacity: full * (1 - sun), backgroundColor: `rgba(226,231,250,${(0.04 + 0.06 * full).toFixed(3)})`, shadowOpacity: 0.35 + 0.4 * full, shadowRadius: 6 + 10 * full }]} />
        )}
        {sun < 1 && <View style={[st.fill, { opacity: (0.7 + 0.25 * full) * (1 - sun) }]} testID="sky-moon-face"><MoonFace age={moon.age} lit={lit} /></View>}
            {sun > 0 && <View style={[st.fill, st.sun, { opacity: 0.85 * sun, shadowOpacity: 0.65 * sun }]} />}
          </View>
          <SkyTime x={p.x} bx={bx} by={by} day={p.day} toGo={toGo} moonName={moon.name} bright={bright} onTap={() => setNow(Date.now())} secret={secret} renew={renew} onSecret={onSecret} />
        </>
      )}
    </View>
  );
};

// tap the sun or moon: "clock · sunrise in …" (sunset by day), the moon's phase name beneath at night; ~3.5 s, then it fades
const SkyTime = ({ x, bx, by, day, toGo, moonName, bright, onTap, secret, renew, onSecret }: { x: number; bx: number; by: number; day: boolean; toGo: string; moonName: string; bright: boolean; onTap: () => void; secret?: boolean; renew?: boolean; onSecret?: () => void }) => {
  // Round 325: while "secrets" is on, the long press keeps the secret row for 5 more minutes
  const act = renew ? "keep the secret modes for 5 more minutes" : secret ? "hide the secret modes" : "reveal the secret modes";
  const st = useStyles();
  const [tip, setTip] = useState(0);
  const [tw, setTw] = useState(0);
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!tip) return;
    o.setValue(0);
    const a = Animated.sequence([Animated.timing(o, { toValue: 1, duration: 350, useNativeDriver: false }), Animated.delay(3150), Animated.timing(o, { toValue: 0, duration: 700, useNativeDriver: false })]);
    a.start(({ finished }) => { if (finished) setTip(0); });
    return () => a.stop();
  }, [tip, o]);
  const time = clock(Date.now());
  return (
    <>
      {/* above the top links in touch order, so a tap near the arc's ends reaches the sun or moon */}
      {/* a tap shows the time; a long press (Round 311) reveals or hides the secret modes, also a screen-reader action */}
      <Pressable style={[st.hit, { left: bx - 19, top: by - 19 }]} onPress={() => { onTap(); setTip(Date.now()); }} onLongPress={onSecret} delayLongPress={600} testID="sky-time-target"
        accessibilityRole="button" accessibilityLabel={`the time is ${time}, ${toGo}${day ? "" : `, ${moonName}`}`}
        accessibilityHint={secret ? "the secret modes are showing above the options link" : undefined}
        accessibilityActions={onSecret ? [{ name: "secret", label: act }, { name: "longpress", label: act }] : undefined}
        onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === "secret" || e.nativeEvent.actionName === "longpress") onSecret?.(); }} />
      {!!tip && (
        <Animated.View pointerEvents="none" onLayout={(e) => setTw(e.nativeEvent.layout.width)} accessibilityLiveRegion="polite"
          style={[st.tip, bright && st.tipBright, { opacity: tw ? o : 0, left: bx - x * tw, top: by + 16 }]} testID="sky-time">
          <Text style={[st.tipClock, bright && st.tipInk]} numberOfLines={1}>{time} <Text style={st.tipSoft} testID="sky-time-togo">· {toGo}</Text></Text>
          {!day && <Text style={[st.tipSoft, bright && st.tipInk]} numberOfLines={1} testID="sky-time-moon">{moonName}</Text>}
        </Animated.View>
      )}
    </>
  );
};

const useStyles = makeStyles(() => ({
  arc: { position: "absolute" },
  line: { position: "absolute", left: 0, top: 0 },
  body: { position: "absolute" },
  fill: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  sun: { borderRadius: 999, backgroundColor: "#ffe3ad", shadowColor: "#ffc46e", shadowRadius: 9, shadowOffset: { width: 0, height: 0 } },
  halo: { position: "absolute", borderRadius: 999, shadowColor: "rgb(226,231,250)", shadowOffset: { width: 0, height: 0 } },
  hit: { position: "absolute", width: 38, height: 38, borderRadius: 19 },
  strip: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  tip: { position: "absolute", alignItems: "center", gap: 2, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: "rgba(12,12,18,0.7)" },
  tipBright: { backgroundColor: "rgba(255,244,226,0.78)" },
  tipClock: { fontFamily: fonts.sans, fontSize: 12, color: "rgba(236,234,246,0.92)", letterSpacing: 0.6 },
  tipSoft: { fontFamily: fonts.sans, fontSize: 10, letterSpacing: 1.2, color: "rgba(236,234,246,0.72)" },
  tipInk: { color: "#2a1a0c" },
}));
