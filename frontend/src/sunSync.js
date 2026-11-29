import { useEffect, useRef, useState } from "react";

// Round 184: follow real sunrise and sunset for the UK (default) or a chosen timezone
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
const KEY_ON = "eigengrau-sun-sync";
const KEY_ZONE = "eigengrau-sun-zone";
const KEY_HERE = "eigengrau-sun-here";
const HERE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const readHere = () => { try { return JSON.parse(localStorage.getItem(KEY_HERE)); } catch { return null; } };
// "here" uses the visitor's own saved device location (Round 186)
const coordsFor = (zoneId) => {
  const here = zoneId === "here" && readHere();
  if (here) return [here.lat, here.lng];
  const z = ZONES.find((x) => x[0] === zoneId) || ZONES[0];
  return [z[2], z[3]];
};
export const displayZone = (zoneId) => (zoneId === "here" ? HERE_TZ : zoneId);
const rad = Math.PI / 180;

// sunrise/sunset (ms, UTC) for the UTC day containing `day`; standard sunrise equation
const sunTimes = (day, lat, lng) => {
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

export const sunState = (zoneId, now = Date.now()) => {
  const [lat, lng] = coordsFor(zoneId);
  const days = [-1, 0, 1, 2].map((d) => sunTimes(now + d * 86400000, lat, lng)).filter(Boolean);
  const day = days.some(([r, s]) => now >= r && now < s);
  const today = sunTimes(now, lat, lng);
  const next = days.map(([r]) => r).filter((r) => r > now).sort((a, b) => a - b)[0];
  return { day, rise: today?.[0], set: today?.[1], nextRise: next };
};

const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export const useSunSync = ({ stopped, morningSide, goSide }) => {
  const [on, setOn] = useState(() => read(KEY_ON, "0") === "1");
  const [zone, setZone] = useState(() => read(KEY_ZONE, "Europe/London"));
  const live = useRef({});
  live.current = { morningSide, goSide };
  const last = useRef(null);
  useEffect(() => { save(KEY_ON, on ? "1" : "0"); }, [on]);
  useEffect(() => { save(KEY_ZONE, zone); }, [zone]);
  useEffect(() => {
    if (!on || stopped) { last.current = null; return; }
    // apply once when turned on (or on START), then only at each sunrise / sunset, so wake up and sleep still work by hand
    const tick = () => {
      const s = sunState(zone, Date.now() + (window.__sunShift || 0));
      window.__sun = { ...s, zone };
      if (last.current === s.day) return;
      last.current = s.day;
      if (s.day !== live.current.morningSide) live.current.goSide(s.day ? "morning" : "eigengrau");
    };
    const t = setTimeout(tick, 50);
    const id = setInterval(tick, window.__sunTick || 30000);
    // a new zone (or turning sync on) re-applies its side once
    return () => { clearTimeout(t); clearInterval(id); last.current = null; };
  }, [on, zone, stopped]);
  const [note, setNote] = useState("");
  const pick = (z) => {
    if (z !== "here") { setZone(z); return; }
    if (!navigator.geolocation) { setNote("location unavailable"); return; }
    setNote("finding you…");
    navigator.geolocation.getCurrentPosition(
      (p) => { save(KEY_HERE, JSON.stringify({ lat: p.coords.latitude, lng: p.coords.longitude })); setNote(""); setZone("here"); last.current = null; },
      () => setNote("location unavailable"),
      { maximumAge: 3600000, timeout: 15000 },
    );
  };
  useEffect(() => {
    if (!note || note === "finding you…") return;
    const t = setTimeout(() => setNote(""), 4000);
    return () => clearTimeout(t);
  }, [note]);
  return { on, toggle: () => setOn((v) => !v), zone, setZone: pick, note };
};

const hhmm = (ms, zone) => (ms ? new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: displayZone(zone) }) : "--:--");

export const SunSyncControl = ({ sync }) => {
  const s = sunState(sync.zone);
  return (
    <span className="sun-sync" data-testid="sun-sync">
      <button className="audio-toggle" onClick={sync.toggle} data-active={sync.on} aria-pressed={sync.on} data-testid="sun-sync-button"
        aria-label="Sync sleepless and morning sides to sunset and sunrise" title={`sunrise ${hhmm(s.rise, sync.zone)} · sunset ${hhmm(s.set, sync.zone)}`}>
        <span className="at-led" />
        <span className="at-label">sun sync</span>
        <span className="at-state" data-testid="sun-sync-button-state">{sync.on ? "on" : "off"}</span>
      </button>
      {sync.on && (
        <select className="sun-zone" value={sync.zone} onChange={(e) => sync.setZone(e.target.value)} aria-label="Timezone for sunrise and sunset" data-testid="sun-zone-select">
          <option value="here">my location</option>
          {ZONES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      )}
      {sync.note && <span className="sun-note" role="status" data-testid="sun-location-note">{sync.note}</span>}
    </span>
  );
};

// Round 186: a gentle "sunrise in 2h 14m" note on the sleepless side while sun sync is on
export const DawnNote = ({ sync, show }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  if (!sync.on || !show) return null;
  const at = Math.max(now, Date.now()) + (window.__sunShift || 0);
  const next = sunState(sync.zone, at).nextRise;
  if (!next) return null;
  const mins = Math.max(1, Math.round((next - at) / 60000));
  return <p className="dawn-note" data-testid="dawn-countdown">sunrise in {Math.floor(mins / 60)}h {mins % 60}m</p>;
};
