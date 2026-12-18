import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { Linking, Platform } from "react-native";
import { storage } from "@/src/utils/storage";

// sunSync.js (Round 261): sun sync is always on, placed by the device's timezone; no location pop-up
const ZONES: [string, number, number][] = [
  ["Europe/London", 51.51, -0.13], ["Europe/Dublin", 53.35, -6.26], ["Europe/Lisbon", 38.72, -9.14],
  ["Europe/Paris", 48.86, 2.35], ["Europe/Berlin", 52.52, 13.4], ["Europe/Madrid", 40.42, -3.7],
  ["Europe/Rome", 41.9, 12.5], ["Europe/Athens", 37.98, 23.73], ["Europe/Moscow", 55.76, 37.62],
  ["Africa/Lagos", 6.52, 3.38], ["Africa/Johannesburg", -26.2, 28.05], ["Asia/Dubai", 25.2, 55.27],
  ["Asia/Kolkata", 19.08, 72.88], ["Asia/Bangkok", 13.76, 100.5], ["Asia/Shanghai", 31.23, 121.47],
  ["Asia/Tokyo", 35.68, 139.69], ["Australia/Sydney", -33.87, 151.21], ["Pacific/Auckland", -36.85, 174.76],
  ["America/Sao_Paulo", -23.55, -46.63], ["America/New_York", 40.71, -74.01], ["America/Chicago", 41.88, -87.63],
  ["America/Denver", 39.74, -104.99], ["America/Los_Angeles", 34.05, -118.24],
];
const HERE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
const offsetOf = (tz: string) => {
  try {
    const m = new Date().toLocaleString("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)(?::(\d+))?/);
    return m ? Number(m[1]) + (Math.sign(Number(m[1]) || 1) * Number(m[2] || 0)) / 60 : 0;
  } catch { return 0; }
};
const tzCoords = (tz: string): [number, number] => {
  const exact = ZONES.find((z) => z[0] === tz);
  if (exact) return [exact[1], exact[2]];
  const off = offsetOf(tz), region = tz.split("/")[0];
  const near = (list: typeof ZONES) => list.sort((x, y) => Math.abs(offsetOf(x[0]) - off) - Math.abs(offsetOf(y[0]) - off))[0];
  const z = near(ZONES.filter((x) => x[0].startsWith(`${region}/`))) || near([...ZONES]);
  return [z[1], off * 15];
};
// Round 273 (website Round 270): the sundial is placed by the phone's own location when allowed; declined or unavailable falls back to the timezone
const TZ_HOME = tzCoords(HERE_TZ);
let [LAT, LNG] = TZ_HOME;
const KEY_HERE = "eigengrau-sun-here";
// Round 305 (website sunSync): "reset to timezone" is remembered, so the location is not asked for again until "use my location"
const KEY_TZ = "eigengrau-sun-tz";
let exact = false;
const placeFns = new Set<() => void>();
const placeChanged = () => placeFns.forEach((f) => f());
export const onPlace = (f: () => void) => { placeFns.add(f); return () => { placeFns.delete(f); }; };
export const usingLocation = () => exact;
export const TZ_CITY = HERE_TZ.split("/").pop()!.replace(/_/g, " ");
const setHere = (h: { lat: number; lng: number } | null) => {
  if (h && Number.isFinite(h.lat) && Number.isFinite(h.lng)) { LAT = h.lat; LNG = h.lng; exact = true; }
  else { [LAT, LNG] = TZ_HOME; exact = false; }
  placeChanged();
};
const fix = async () => {
  const p = (await Location.getLastKnownPositionAsync({ maxAge: 6 * 3600000 })) || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
  if (!p || (await storage.getItem(KEY_TZ, false))) return;
  const here = { lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2) };
  await storage.setItem(KEY_HERE, `${here.lat},${here.lng}`);
  setHere(here);
};
// asked once, on the first open; later opens refresh the place quietly if it was allowed, and never ask again
export const askLocation = async (done: () => void) => {
  if (await storage.getItem(KEY_TZ, false)) { done(); return; }
  const saved = String((await storage.getItem(KEY_HERE, "")) || "").split(",").map(Number);
  if (saved.length === 2) setHere({ lat: saved[0], lng: saved[1] });
  done();
  try {
    const asked = await storage.getItem("eigengrau-location-asked", false);
    let perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted && !asked && perm.canAskAgain) {
      await storage.setItem("eigengrau-location-asked", true);
      perm = await Location.requestForegroundPermissionsAsync();
    }
    if (!perm.granted) return;
    await fix();
    done();
  } catch { /* no location: the timezone stays */ }
};
// stops using the exact location (forgotten), places the sun and moon by the timezone, and does not ask again
export const resetToTimezone = async () => {
  await storage.setItem(KEY_TZ, true);
  await storage.removeItem(KEY_HERE);
  setHere(null);
};
// asks again; iOS only shows its question once, so a past "don't allow" opens this app's settings instead
export const askMyLocation = async () => {
  await storage.removeItem(KEY_TZ);
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await Location.requestForegroundPermissionsAsync();
    if (perm.granted) await fix();
    else if (Platform.OS !== "web") Linking.openSettings();
  } catch { /* no location: the timezone stays */ }
};
const rad = Math.PI / 180;
const DAY = 86400000;

const sunTimes = (day: number, lat: number, lng: number): number[] | null => {
  const n = Math.floor(day / DAY) - 10957 + 0.0008;
  const J = n - lng / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + J + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (cosW > 1) return null;
  if (cosW < -1) return [transit, transit + 1].map((j) => (j - 2440587.5) * DAY - 43200000);
  const w = Math.acos(cosW) / rad / 360;
  return [transit - w, transit + w].map((j) => (j - 2440587.5) * DAY);
};

// Round 339/343 (website SunCalendar nextSunPair): the next sunset and the sunrise after it, from the sundial's own place;
// polar day comes back as a made-up 24 hour span, which has no real sunset or sunrise
export const nextSunPair = (now = Date.now()) => {
  const days = [-1, 0, 1, 2, 3].map((d) => sunTimes(now + d * DAY, LAT, LNG)).filter((d) => d && Math.round(d[1] - d[0]) !== DAY) as number[][];
  const set = days.map((d) => d[1]).filter((s) => s > now).sort((a, b) => a - b)[0];
  const rise = set && days.map((d) => d[0]).filter((r) => r > set).sort((a, b) => a - b)[0];
  return set && rise ? { set, rise } : null;
};

export const sunState = (now = Date.now()) => {
  const days = [-1, 0, 1, 2].map((d) => sunTimes(now + d * DAY, LAT, LNG)).filter(Boolean) as number[][];
  const day = days.some(([r, s]) => now >= r && now < s);
  const next = days.map(([r]) => r).filter((r) => r > now).sort((a, b) => a - b)[0];
  return { day, nextRise: next };
};

// Round 268 sundial: the sun runs right (sunrise) -> over the top -> left (sunset); the moon runs left (sunset) -> right (sunrise).
// x is 0 (left, sleepless MODES) .. 1 (right, morning MODES); sun is 0 (moon) .. 1 (sun), easing over MORPH around each sunrise/sunset
export const MORPH = 8 * 60000;
const ease = (t: number) => t * t * (3 - 2 * t);
const events = (now: number) => {
  const ev: [number, boolean][] = [];
  [-2, -1, 0, 1, 2].forEach((d) => {
    const t = sunTimes(now + d * DAY, LAT, LNG);
    if (t && t[1] - t[0] < DAY * 0.999) ev.push([t[0], true], [t[1], false]);
  });
  if (ev.length < 4) {
    // polar day or night: fall back to a 06:00 sunrise and 18:00 sunset on the local clock
    const mid = new Date(now); mid.setHours(0, 0, 0, 0);
    [-1, 0, 1].forEach((d) => ev.push([mid.getTime() + d * DAY + 6 * 3600000, true], [mid.getTime() + d * DAY + 18 * 3600000, false]));
  }
  return ev.sort((x, y) => x[0] - y[0]);
};
export const dialPlace = (now = Date.now()) => {
  const ev = events(now);
  const i = ev.findIndex(([t]) => t > now);
  const [last, rose] = ev[i - 1], [next] = ev[i];
  const f = (now - last) / (next - last);
  const near = Math.min(now - last, next - now) / (MORPH / 2);
  const sun = ease(rose ? Math.min(1, 0.5 + 0.5 * near) : Math.max(0, 0.5 - 0.5 * near));
  // Round 295: rise / set are the sunrise and sunset either side of now (for "sunrise in …" / "sunset in …" and the dawn colour)
  return { day: rose, f, x: rose ? 1 - f : f, y: 4 * f * (1 - f), sun, morphing: near < 1, rise: rose ? last : next, set: rose ? next : last };
};
// Round 295 (website sunSync.noonAltitude): today's noon sun height here, in degrees, for the arc's seasonal height
export const noonAltitude = (now = Date.now(), lat = LAT) => {
  const n = Math.floor(now / DAY) - 10957 + 0.0008;
  const M = (357.5291 + 0.98560028 * n) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad)) / rad;
  return 90 - Math.abs(lat - dec);
};

// arrival stays where it is; the sky only switches sides at the next sunrise or sunset (a manual switch holds until then)
// Round 298 (website sunSync.sidesOpen): the sky decides which sides are open. "wakened" from an hour before sunrise until
// sunset; "sleepless" from an hour before sunset until sunrise (both in the hour before each). Same sunrise/sunset as the sundial
const HOUR = 3600000;
export type Sides = { night: boolean; morning: boolean };
export const sidesOpen = (now = Date.now()): Sides => {
  const w = [-1, 0, 1].map((d) => sunTimes(now + d * DAY, LAT, LNG)).filter(Boolean) as number[][];
  if (!w.length) return { night: true, morning: true };
  return { morning: w.some(([r, s]) => now >= r - HOUR && now < s), night: !w.some(([r, s]) => now >= r && now < s - HOUR) };
};
export const useSides = () => {
  const [sides, setSides] = useState(() => sidesOpen());
  useEffect(() => {
    const tick = () => setSides((o) => { const n = sidesOpen(); return o.night === n.night && o.morning === n.morning ? o : n; });
    tick();
    const id = setInterval(tick, 30000);
    const off = onPlace(tick);
    return () => { clearInterval(id); off(); };
  }, []);
  return sides;
};
// Round 298: for the first 30 seconds of every hour the secret modes show in the open list
export const useSecretHour = () => {
  const read = () => { const d = new Date(Date.now()); return d.getMinutes() === 0 && d.getSeconds() < 30; };
  const [on, setOn] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setOn(read()), 1000);
    return () => clearInterval(id);
  }, []);
  return on;
};

export const useSunSync = ({ morningSide, goSide }: { morningSide: boolean; goSide: (id: string) => void }) => {
  const live = useRef({ morningSide, goSide });
  live.current = { morningSide, goSide };
  useEffect(() => {
    let last: boolean | null = null;
    const tick = () => {
      const s = sunState();
      if (last === null) { last = s.day; return; }
      if (last === s.day) return;
      last = s.day;
      if (s.day !== live.current.morningSide) live.current.goSide(s.day ? "morning" : "eigengrau");
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
};

// moon.js: the real moon's phase, always on; nights (not Eigengrau) grow deeper towards new moon
export const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
export const moonPhase = (now = Date.now()) => {
  const age = ((((now - NEW_MOON) / DAY) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  const waxing = age < SYNODIC / 2;
  const name = lit < 0.03 ? NAMES[0] : lit > 0.97 ? NAMES[4] : lit >= 0.4 && lit <= 0.6 ? NAMES[waxing ? 2 : 6] : lit < 0.4 ? NAMES[waxing ? 1 : 7] : NAMES[waxing ? 3 : 5];
  return { age, lit, name };
};
// Round 342/347 (website moon.nextMoonEvents): the next full and new moon from the same cycle the sundial's moon uses
export const nextMoonEvents = (now = Date.now()) => {
  const { age } = moonPhase(now);
  const half = SYNODIC / 2;
  return { full: now + ((age < half ? half : SYNODIC + half) - age) * DAY, new: now + (SYNODIC - age) * DAY };
};
export const useMoon = () => {
  const [phase, setPhase] = useState(() => moonPhase());
  useEffect(() => {
    const id = setInterval(() => setPhase(moonPhase()), 60000);
    return () => clearInterval(id);
  }, []);
  return phase;
};
