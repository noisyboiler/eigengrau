import { useEffect, useRef, useState } from "react";
import { HERE_TZ, ZONES, placeCoords, sunTimes, usingLocation } from "@/sunSync";
import { nextMoonEvents } from "@/moon";

const DAY = 86400000;
// Round 339: the next sunset and the sunrise after it, from the sundial's own source (exact location if allowed, else the timezone city)
export const nextSunPair = (now = Date.now()) => {
  const [lat, lng] = placeCoords();
  // polar day comes back as a made-up 24 hour span; it has no real sunset or sunrise
  const days = [-1, 0, 1, 2, 3].map((d) => sunTimes(now + d * DAY, lat, lng)).filter((d) => d && Math.round(d[1] - d[0]) !== DAY);
  const set = days.map((d) => d[1]).filter((s) => s > now).sort((a, b) => a - b)[0];
  const rise = set && days.map((d) => d[0]).filter((r) => r > set).sort((a, b) => a - b)[0];
  return set && rise ? { set, rise } : null;
};
const placeName = () => (usingLocation() ? "your location" : (ZONES.find((z) => z[0] === HERE_TZ)?.[1] || HERE_TZ.split("/").pop().replace(/_/g, " ")));

// Round 342: sun events first, then the next full and new moon (same cycle as the sundial's moon) in time order
export const calendarEvents = (now = Date.now()) => {
  const pair = nextSunPair(now), moon = nextMoonEvents(now);
  const moons = [["full moon", moon.full], ["new moon", moon.new]].sort((a, b) => a[1] - b[1]);
  return { pair, events: [...(pair ? [["sunset", pair.set], ["sunrise", pair.rise]] : []), ...moons] };
};

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const EVENT_MS = 15 * 60000;
const esc = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
const isMoon = (kind) => kind.includes("moon");
const about = (kind, place) => (isMoon(kind) ? `the ${kind}, from the eigengrau.life sundial's moon.` : `${kind} at ${place}, from the eigengrau.life sundial.`);
const vevent = (kind, ms, place) => [
  "BEGIN:VEVENT", `UID:${kind.replace(" ", "-")}-${stamp(ms)}@eigengrau.life`, `DTSTAMP:${stamp(Date.now())}`,
  `DTSTART:${stamp(ms)}`, `DTEND:${stamp(ms + EVENT_MS)}`, `SUMMARY:${kind} · eigengrau`,
  `DESCRIPTION:${esc(about(kind, place))}`, ...(isMoon(kind) ? [] : [`LOCATION:${esc(place)}`]), "TRANSP:TRANSPARENT", "END:VEVENT",
];
export const sunIcs = (events, place) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//eigengrau.life//sun//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  ...events.flatMap(([kind, ms]) => vevent(kind, ms, place)), "END:VCALENDAR"].join("\r\n");
const google = (kind, ms, place) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${kind} · eigengrau`)}&dates=${stamp(ms)}/${stamp(ms + EVENT_MS)}&details=${encodeURIComponent(about(kind, place))}`;
const fmt = (ms, kind) => new Date(ms).toLocaleString([], isMoon(kind)
  ? { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }
  : { weekday: "short", hour: "numeric", minute: "2-digit" });
const tid = (kind) => kind.replace(" ", "-");

export const SunCalendar = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const { pair, events } = open ? calendarEvents() : { pair: null, events: [] };
  const place = placeName();
  const download = () => {
    const url = URL.createObjectURL(new Blob([sunIcs(events, place)], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "eigengrau-sun-and-moon.ics" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return (
    <div ref={ref} className="story-book" data-testid="sun-calendar">
      <button type="button" className="ml-item now-sleep-link story-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label="add sunset and sunrise, and the next full moon and new moon, to your calendar" data-testid="sun-calendar-button">
        <span className="ml-dot" /><span className="ns-sleep">add sunset &amp; sunrise to calendar</span>
      </button>
      {open && (
        <div className="awake-panel story-panel" role="group" aria-label="add sunset, sunrise and moon phases to your calendar" data-testid="sun-calendar-panel">
          <span className="awake-sub">from the sundial · {place}</span>
          {!pair && <span className="story-note" data-testid="sun-calendar-none">no sunset or sunrise here in the next few days</span>}
          {events.map(([kind, ms]) => (
            <span key={kind} className="story-a sun-cal-time" data-testid={`sun-calendar-${tid(kind)}`}>{kind} <b>{fmt(ms, kind)}</b></span>
          ))}
          <button type="button" className="story-close sun-cal-get" onClick={download} data-testid="sun-calendar-download">add all {events.length}: Apple, Outlook or any calendar</button>
          <span className="story-note">Google Calendar: {events.map(([kind, ms], i) => (
            <span key={kind}>{i ? " · " : ""}<a className="story-a" href={google(kind, ms, place)} target="_blank" rel="noopener noreferrer" data-testid={`sun-calendar-google-${tid(kind)}`}>{kind}</a></span>
          ))}</span>
          <span className="story-note">no sign-in; nothing is sent to us</span>
          <button type="button" className="story-close" onClick={() => setOpen(false)} aria-label="close" data-testid="sun-calendar-close">close</button>
        </div>
      )}
    </div>
  );
};
