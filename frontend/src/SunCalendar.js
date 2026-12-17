import { useEffect, useRef, useState } from "react";
import { HERE_TZ, ZONES, placeCoords, sunTimes, usingLocation } from "@/sunSync";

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

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const EVENT_MS = 15 * 60000;
const esc = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
const vevent = (kind, ms, place) => [
  "BEGIN:VEVENT", `UID:${kind}-${stamp(ms)}@eigengrau.life`, `DTSTAMP:${stamp(Date.now())}`,
  `DTSTART:${stamp(ms)}`, `DTEND:${stamp(ms + EVENT_MS)}`, `SUMMARY:${kind} · eigengrau`,
  `DESCRIPTION:${esc(`${kind} at ${place}, from the eigengrau.life sundial.`)}`, `LOCATION:${esc(place)}`, "TRANSP:TRANSPARENT", "END:VEVENT",
];
export const sunIcs = (pair, place) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//eigengrau.life//sun//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  ...vevent("sunset", pair.set, place), ...vevent("sunrise", pair.rise, place), "END:VCALENDAR"].join("\r\n");
const google = (kind, ms, place) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${kind} · eigengrau`)}&dates=${stamp(ms)}/${stamp(ms + EVENT_MS)}&details=${encodeURIComponent(`${kind} at ${place}, from the eigengrau.life sundial.`)}`;
const fmt = (ms) => new Date(ms).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });

export const SunCalendar = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const pair = open ? nextSunPair() : null;
  const place = placeName();
  const download = () => {
    const url = URL.createObjectURL(new Blob([sunIcs(pair, place)], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "eigengrau-sunset-sunrise.ics" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return (
    <div ref={ref} className="story-book" data-testid="sun-calendar">
      <button type="button" className="ml-item now-sleep-link story-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label="add sunset and sunrise to your calendar" data-testid="sun-calendar-button">
        <span className="ml-dot" /><span className="ns-sleep">add sunset &amp; sunrise to calendar</span>
      </button>
      {open && (
        <div className="awake-panel story-panel" role="group" aria-label="add sunset and sunrise to your calendar" data-testid="sun-calendar-panel">
          {pair ? (
            <>
              <span className="awake-sub">from the sundial · {place}</span>
              <span className="story-a sun-cal-time" data-testid="sun-calendar-sunset">sunset <b>{fmt(pair.set)}</b></span>
              <span className="story-a sun-cal-time" data-testid="sun-calendar-sunrise">sunrise <b>{fmt(pair.rise)}</b></span>
              <button type="button" className="story-close sun-cal-get" onClick={download} data-testid="sun-calendar-download">add both: Apple, Outlook or any calendar</button>
              <span className="story-note">Google Calendar: <a className="story-a" href={google("sunset", pair.set, place)} target="_blank" rel="noopener noreferrer" data-testid="sun-calendar-google-sunset">sunset</a> · <a className="story-a" href={google("sunrise", pair.rise, place)} target="_blank" rel="noopener noreferrer" data-testid="sun-calendar-google-sunrise">sunrise</a></span>
              <span className="story-note">no sign-in; nothing is sent to us</span>
            </>
          ) : <span className="awake-sub" data-testid="sun-calendar-none">no sunset or sunrise here in the next few days</span>}
          <button type="button" className="story-close" onClick={() => setOpen(false)} aria-label="close" data-testid="sun-calendar-close">close</button>
        </div>
      )}
    </div>
  );
};
