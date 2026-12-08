import { useEffect, useRef, useState } from "react";

// Round 184: follow real sunrise and sunset; Round 261: always on, placed by the visitor's timezone
export const ZONES = [
  ["Europe/London", "United Kingdom", 51.51, -0.13],
  ["Europe/Dublin", "Ireland", 53.35, -6.26],
  ["Europe/Lisbon", "Lisbon", 38.72, -9.14],
  ["Europe/Paris", "Paris", 48.86, 2.35],
  ["Europe/Berlin", "Berlin", 52.52, 13.4],
  ["Europe/Madrid", "Madrid", 40.42, -3.7],
  ["Europe/Rome", "Rome", 41.9, 12.5],
  ["Europe/Athens", "Athens", 37.98, 23.73],
  ["Europe/Moscow", "Moscow", 55.76, 37.62],
  ["Africa/Lagos", "Lagos", 6.52, 3.38],
  ["Africa/Johannesburg", "Johannesburg", -26.2, 28.05],
  ["Asia/Dubai", "Dubai", 25.2, 55.27],
  ["Asia/Kolkata", "India", 19.08, 72.88],
  ["Asia/Bangkok", "Bangkok", 13.76, 100.5],
  ["Asia/Shanghai", "China", 31.23, 121.47],
  ["Asia/Tokyo", "Tokyo", 35.68, 139.69],
  ["Australia/Sydney", "Sydney", -33.87, 151.21],
  ["Pacific/Auckland", "Auckland", -36.85, 174.76],
  ["America/Sao_Paulo", "São Paulo", -23.55, -46.63],
  ["America/New_York", "New York", 40.71, -74.01],
  ["America/Chicago", "Chicago", 41.88, -87.63],
  ["America/Denver", "Denver", 39.74, -104.99],
  ["America/Los_Angeles", "Los Angeles", 34.05, -118.24],
];
const KEY_HERE = "eigengrau-sun-here";
const HERE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
const readHere = () => { try { return JSON.parse(localStorage.getItem(KEY_HERE)); } catch { return null; } };
const offsetOf = (tz) => {
  try {
    const m = new Date().toLocaleString("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)(?::(\d+))?/);
    return m ? Number(m[1]) + Math.sign(Number(m[1]) || 1) * Number(m[2] || 0) / 60 : 0;
  } catch { return 0; }
};
// Round 261: the place comes from the visitor's timezone (a saved "my location" from before still wins)
const tzCoords = (tz) => {
  const exact = ZONES.find((z) => z[0] === tz);
  if (exact) return [exact[2], exact[3]];
  const off = offsetOf(tz), region = tz.split("/")[0];
  const near = (list) => list.sort((x, y) => Math.abs(offsetOf(x[0]) - off) - Math.abs(offsetOf(y[0]) - off))[0];
  const z = near(ZONES.filter((x) => x[0].startsWith(`${region}/`))) || near([...ZONES]);
  return [z[2], off * 15];
};
const AUTO = tzCoords(HERE_TZ);
// Round 270: ask the browser for the visitor's location to place the sundial; declined or unavailable falls back to the timezone
// Round 305: "reset to timezone" is remembered, so the location is not asked for again until "use my location"
const KEY_TZ = "eigengrau-sun-tz";
const placeChanged = () => window.dispatchEvent(new Event("sun:place"));
export const askLocation = (done) => {
  if (!navigator.geolocation || localStorage.getItem(KEY_TZ)) return;
  navigator.geolocation.getCurrentPosition((p) => {
    if (localStorage.getItem(KEY_TZ)) return;
    localStorage.setItem(KEY_HERE, JSON.stringify({ lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2), from: "browser" }));
    placeChanged();
    done?.();
  }, () => {}, { maximumAge: 6 * 3600000, timeout: 20000 });
};
export const usingLocation = () => !!readHere();
export const resetToTimezone = () => { localStorage.setItem(KEY_TZ, "1"); localStorage.removeItem(KEY_HERE); placeChanged(); };
export const askMyLocation = () => { localStorage.removeItem(KEY_TZ); askLocation(); };
export { HERE_TZ };
export const placeCoords = () => { const here = readHere(); return here ? [here.lat, here.lng] : AUTO; };
const rad = Math.PI / 180;

// sunrise/sunset (ms, UTC) for the UTC day containing `day`; standard sunrise equation
export const sunTimes = (day, lat, lng) => {
  const n = Math.floor(day / 86400000) - 10957 + 0.0008;
  const J = n - lng / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + J + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (cosW > 1) return null; // polar night
  if (cosW < -1) return [transit, transit + 1].map((j) => (j - 2440587.5) * 86400000 - 43200000); // polar day
  const w = Math.acos(cosW) / rad / 360;
  return [transit - w, transit + w].map((j) => (j - 2440587.5) * 86400000);
};

// Round 295: the sun's highest altitude today (degrees) at the visitor's place
export const noonAltitude = (now, lat) => {
  const n = Math.floor(now / 86400000) - 10957 + 0.0008;
  const M = (357.5291 + 0.98560028 * n) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad)) / rad;
  return 90 - Math.abs(lat - dec);
};

export const sunState = (now = Date.now()) => {
  const [lat, lng] = placeCoords();
  const days = [-1, 0, 1, 2].map((d) => sunTimes(now + d * 86400000, lat, lng)).filter(Boolean);
  const day = days.some(([r, s]) => now >= r && now < s);
  const today = sunTimes(now, lat, lng);
  const next = days.map(([r]) => r).filter((r) => r > now).sort((a, b) => a - b)[0];
  return { day, rise: today?.[0], set: today?.[1], nextRise: next };
};

// Round 298: the sky decides which sides show. "wakened" shows from an hour before sunrise until sunset;
// "sleepless" from an hour before sunset until sunrise (both in the hour before each)
const HOUR = 3600000;
export const sidesOpen = (now) => {
  const [lat, lng] = placeCoords();
  const w = [-1, 0, 1].map((d) => sunTimes(now + d * 86400000, lat, lng)).filter(Boolean);
  if (!w.length) return { night: true, morning: true };
  return {
    morning: w.some(([r, s]) => now >= r - HOUR && now < s),
    night: !w.some(([r, s]) => now >= r && now < s - HOUR),
  };
};
export const useSides = () => {
  const read = () => sidesOpen(Date.now() + (window.__sunShift || 0));
  const [sides, setSides] = useState(read);
  useEffect(() => {
    const tick = () => setSides((o) => { const n = read(); return o.night === n.night && o.morning === n.morning ? o : n; });
    const id = setInterval(tick, window.__sunTick || 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { window.__sides = sides; }, [sides]);
  return sides;
};
// Round 298: for the first 30 seconds of every hour the secret modes show in the lists
export const useSecretHour = () => {
  const read = () => new Date(Date.now() + (window.__sunShift || 0)).getMinutes() === 0 && new Date(Date.now() + (window.__sunShift || 0)).getSeconds() < 30;
  const [on, setOn] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setOn(read()), 1000);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.__secretHour = on; }, [on]);
  return on;
};

// Round 261: sun sync is always on. Arrival stays on Eigengrau; the sky only switches sides at the next sunrise or sunset
export const useSunSync = ({ stopped, morningSide, goSide }) => {
  const live = useRef({});
  live.current = { morningSide, goSide };
  const last = useRef(null);
  useEffect(() => {
    if (stopped) return;
    const tick = () => {
      const s = sunState(Date.now() + (window.__sunShift || 0));
      window.__sun = { ...s, zone: HERE_TZ };
      if (last.current === null) { last.current = s.day; return; }
      if (last.current === s.day) return;
      last.current = s.day;
      if (s.day !== live.current.morningSide) live.current.goSide(s.day ? "morning" : "eigengrau");
    };
    tick();
    const id = setInterval(tick, window.__sunTick || 30000);
    return () => clearInterval(id);
  }, [stopped]);
  return { on: true, zone: HERE_TZ };
};

// Round 186: a gentle "sunrise in 2h 14m" note on the sleepless side while sun sync is on
export const DawnNote = ({ sync, show }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  if (!show) return null;
  const at = Math.max(now, Date.now()) + (window.__sunShift || 0);
  const st = sunState(at), next = st.nextRise;
  // only while it is night: in daylight the sun is already up on the sky arc
  if (!next || st.day) return null;
  const mins = Math.max(1, Math.round((next - at) / 60000));
  return <p className="dawn-note" data-testid="dawn-countdown">sunrise in {Math.floor(mins / 60)}h {mins % 60}m</p>;
};

// Round 317: at night the open tab's title shows the time to sunrise; by day (and in the saved page) it is the home title
export const HOME_TITLE = "you own your time: eigengrau";
export const useTabTitle = () => {
  useEffect(() => {
    const tick = () => {
      const at = Date.now() + (window.__sunShift || 0);
      const st = sunState(at), next = st.nextRise;
      let t = HOME_TITLE;
      if (!st.day && next) {
        const mins = Math.max(1, Math.round((next - at) / 60000));
        t = `sunrise in ${Math.floor(mins / 60)}h ${mins % 60}m: eigengrau`;
      }
      if (document.title !== t) document.title = t;
    };
    tick();
    const id = setInterval(tick, window.__sunTick || 15000);
    window.addEventListener("sun:place", tick);
    return () => { clearInterval(id); window.removeEventListener("sun:place", tick); document.title = HOME_TITLE; };
  }, []);
};
