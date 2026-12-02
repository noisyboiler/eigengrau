import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { storage } from "@/src/utils/storage";
import { useStored } from "./useStored";

// sunSync.js: follow real sunrise and sunset for the UK (default), a chosen place, or "my location"
export const ZONES: [string, string, number, number][] = [
  ["Europe/London", "United Kingdom", 51.51, -0.13], ["Europe/Dublin", "Ireland", 53.35, -6.26], ["Europe/Lisbon", "Lisbon", 38.72, -9.14],
  ["Europe/Paris", "Paris", 48.86, 2.35], ["Europe/Berlin", "Berlin", 52.52, 13.4], ["Europe/Madrid", "Madrid", 40.42, -3.7],
  ["Europe/Rome", "Rome", 41.9, 12.5], ["Europe/Athens", "Athens", 37.98, 23.73], ["Europe/Moscow", "Moscow", 55.76, 37.62],
  ["Africa/Lagos", "Lagos", 6.52, 3.38], ["Africa/Johannesburg", "Johannesburg", -26.2, 28.05], ["Asia/Dubai", "Dubai", 25.2, 55.27],
  ["Asia/Kolkata", "India", 19.08, 72.88], ["Asia/Bangkok", "Bangkok", 13.76, 100.5], ["Asia/Shanghai", "China", 31.23, 121.47],
  ["Asia/Tokyo", "Tokyo", 35.68, 139.69], ["Australia/Sydney", "Sydney", -33.87, 151.21], ["Pacific/Auckland", "Auckland", -36.85, 174.76],
  ["America/Sao_Paulo", "São Paulo", -23.55, -46.63], ["America/New_York", "New York", 40.71, -74.01], ["America/Chicago", "Chicago", 41.88, -87.63],
  ["America/Denver", "Denver", 39.74, -104.99], ["America/Los_Angeles", "Los Angeles", 34.05, -118.24],
];
const HERE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
let here: { lat: number; lng: number } | null = null;
storage.getItem("eigengrau-sun-here", "").then((v) => { try { here = v ? JSON.parse(String(v)) : null; } catch { here = null; } });
const coordsFor = (zone: string) => {
  if (zone === "here" && here) return [here.lat, here.lng];
  const z = ZONES.find((x) => x[0] === zone) || ZONES[0];
  return [z[2], z[3]];
};
export const displayZone = (zone: string) => (zone === "here" ? HERE_TZ : zone);
const rad = Math.PI / 180;

const sunTimes = (day: number, lat: number, lng: number): number[] | null => {
  const n = Math.floor(day / 86400000) - 10957 + 0.0008;
  const J = n - lng / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + J + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad));
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (cosW > 1) return null;
  if (cosW < -1) return [transit, transit + 1].map((j) => (j - 2440587.5) * 86400000 - 43200000);
  const w = Math.acos(cosW) / rad / 360;
  return [transit - w, transit + w].map((j) => (j - 2440587.5) * 86400000);
};

export const sunState = (zone: string, now = Date.now()) => {
  const [lat, lng] = coordsFor(zone);
  const days = [-1, 0, 1, 2].map((d) => sunTimes(now + d * 86400000, lat, lng)).filter(Boolean) as number[][];
  const day = days.some(([r, s]) => now >= r && now < s);
  const today = sunTimes(now, lat, lng);
  const next = days.map(([r]) => r).filter((r) => r > now).sort((a, b) => a - b)[0];
  return { day, rise: today?.[0], set: today?.[1], nextRise: next };
};

export const hhmm = (ms: number | undefined, zone: string) => {
  if (!ms) return "--:--";
  try { return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: displayZone(zone) }); } catch { return new Date(ms).toTimeString().slice(0, 5); }
};

export const useSunSync = ({ morningSide, goSide }: { morningSide: boolean; goSide: (id: string) => void }) => {
  const [on, setOn] = useStored<boolean>("eigengrau-sun-sync", false);
  const [zone, setZone] = useStored<string>("eigengrau-sun-zone", "Europe/London");
  const live = useRef({ morningSide, goSide });
  live.current = { morningSide, goSide };
  const last = useRef<boolean | null>(null);
  useEffect(() => {
    if (!on) { last.current = null; return; }
    const tick = () => {
      const s = sunState(zone);
      if (last.current === s.day) return;
      last.current = s.day;
      if (s.day !== live.current.morningSide) live.current.goSide(s.day ? "morning" : "eigengrau");
    };
    const t = setTimeout(tick, 50);
    const id = setInterval(tick, 30000);
    return () => { clearTimeout(t); clearInterval(id); last.current = null; };
  }, [on, zone]);
  const [note, setNote] = useState("");
  const pick = async (z: string) => {
    if (z !== "here") { setZone(z); return; }
    setNote("finding you…");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") { setNote("location unavailable"); return; }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
      here = { lat: p.coords.latitude, lng: p.coords.longitude };
      storage.setItem("eigengrau-sun-here", JSON.stringify(here));
      setNote("");
      last.current = null;
      setZone("here");
    } catch { setNote("location unavailable"); }
  };
  useEffect(() => {
    if (!note || note === "finding you…") return;
    const t = setTimeout(() => setNote(""), 4000);
    return () => clearTimeout(t);
  }, [note]);
  return { on, toggle: () => setOn((v) => !v), zone, setZone: pick, note };
};

// moon.js: the real moon's phase; nights grow deeper towards new moon
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
export const moonPhase = (now = Date.now()) => {
  const age = ((((now - NEW_MOON) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  const waxing = age < SYNODIC / 2;
  const name = lit < 0.03 ? NAMES[0] : lit > 0.97 ? NAMES[4] : lit >= 0.4 && lit <= 0.6 ? NAMES[waxing ? 2 : 6] : lit < 0.4 ? NAMES[waxing ? 1 : 7] : NAMES[waxing ? 3 : 5];
  return { age, lit, name };
};
export const litPct = (lit: number) => (lit < 0.03 ? Math.min(2, Math.round(lit * 100)) : lit > 0.97 ? Math.max(98, Math.round(lit * 100)) : Math.round(lit * 100));
export const useMoonSync = () => {
  const [on, setOn] = useStored<boolean>("eigengrau-moon-sync", false);
  const [phase, setPhase] = useState(() => moonPhase());
  useEffect(() => {
    const id = setInterval(() => setPhase(moonPhase()), 60000);
    return () => clearInterval(id);
  }, []);
  return { on, toggle: () => setOn((v) => !v), phase, depth: 1 - phase.lit };
};
