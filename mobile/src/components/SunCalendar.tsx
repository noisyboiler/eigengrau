// Round 339/343 (website SunCalendar.js): "add sunset & sunrise to calendar" in options. It offers the next sunset and the
// sunrise after it, from the sundial's own source (the phone's location if allowed, otherwise the timezone city), as one
// calendar file (shared to Calendar, Outlook, Files or any app; on the web it downloads) or as Google Calendar links in the
// browser. No sign-in, no calendar permission, nothing sent anywhere.
// Round 342/347 (website): plus the next full moon and new moon, from the same 29.5-day cycle as the sundial's moon.
import { useState } from "react";
import { Linking, Platform, Text, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { TZ_CITY, nextMoonEvents, nextSunPair, usingLocation } from "@/src/hooks/useSky";
import { Btn, ModeItem, P, Sheet } from "@/src/components/ui";
import { fonts, makeStyles } from "@/src/theme";

const EVENT_MS = 15 * 60000;
const FILE = "eigengrau-sun-and-moon.ics";
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
const placeName = () => (usingLocation() ? "your location" : TZ_CITY);
type Ev = [string, number];
// sun events first, then the next full and new moon in time order
export const calendarEvents = (now = Date.now()) => {
  const pair = nextSunPair(now), moon = nextMoonEvents(now);
  const moons: Ev[] = ([["full moon", moon.full], ["new moon", moon.new]] as Ev[]).sort((a, b) => a[1] - b[1]);
  return { pair, events: [...(pair ? ([["sunset", pair.set], ["sunrise", pair.rise]] as Ev[]) : []), ...moons] };
};
const isMoon = (kind: string) => kind.includes("moon");
const about = (kind: string, place: string) => (isMoon(kind) ? `the ${kind}, from the eigengrau.life sundial's moon.` : `${kind} at ${place}, from the eigengrau.life sundial.`);
const vevent = (kind: string, ms: number, place: string) => [
  "BEGIN:VEVENT", `UID:${kind.replace(" ", "-")}-${stamp(ms)}@eigengrau.life`, `DTSTAMP:${stamp(Date.now())}`,
  `DTSTART:${stamp(ms)}`, `DTEND:${stamp(ms + EVENT_MS)}`, `SUMMARY:${kind} · eigengrau`,
  `DESCRIPTION:${esc(about(kind, place))}`, ...(isMoon(kind) ? [] : [`LOCATION:${esc(place)}`]), "TRANSP:TRANSPARENT", "END:VEVENT",
];
export const sunIcs = (events: Ev[], place: string) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//eigengrau.life//sun//EN",
  "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...events.flatMap(([kind, ms]) => vevent(kind, ms, place)), "END:VCALENDAR"].join("\r\n");
const google = (kind: string, ms: number, place: string) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${kind} · eigengrau`)}&dates=${stamp(ms)}/${stamp(ms + EVENT_MS)}&details=${encodeURIComponent(about(kind, place))}`;
const fmt = (ms: number, kind: string) => new Date(ms).toLocaleString([], isMoon(kind)
  ? { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }
  : { weekday: "short", hour: "numeric", minute: "2-digit" });
const tid = (kind: string) => kind.replace(" ", "-");

const saveIcs = async (ics: string) => {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: FILE });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  const f = new File(Paths.cache, FILE);
  if (f.exists) f.delete();
  f.create();
  f.write(ics);
  await Sharing.shareAsync(f.uri, { mimeType: "text/calendar", UTI: "com.apple.ical.ics", dialogTitle: "add sunset and sunrise to your calendar" });
};

export const SunCalendar = ({ big }: { big?: number }) => {
  const st = useStyles();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(false);
  const { pair, events } = open ? calendarEvents() : { pair: null, events: [] as Ev[] };
  const place = placeName();
  const add = () => { saveIcs(sunIcs(events, place)).then(() => setErr(false), () => setErr(true)); };
  return (
    <View testID="sun-calendar">
      <ModeItem label="add sunset & sunrise to calendar" active={open} big={big} color="#c2510f" onPress={() => { setErr(false); setOpen(true); }}
        testID="sun-calendar-button" a11y="add sunset and sunrise, and the next full moon and new moon, to your calendar" />
      <Sheet open={open} onClose={() => setOpen(false)} title="sun & moon" testID="sun-calendar-panel">
        <Text style={st.sub} testID="sun-calendar-place">from the sundial · {place}</Text>
        {!pair && <Text style={st.note} testID="sun-calendar-none">no sunset or sunrise here in the next few days</Text>}
        {events.map(([kind, ms]) => (
          <Text key={kind} style={st.time} testID={`sun-calendar-${tid(kind)}`}>{kind} <Text style={st.b}>{fmt(ms, kind)}</Text></Text>
        ))}
        <Btn label={`add all ${events.length}: Apple, Outlook or any calendar`} onPress={add} testID="sun-calendar-download" />
        {err && <P style={st.note} testID="sun-calendar-error">couldn&apos;t open the calendar file here; try the Google links</P>}
        <View style={st.row}>
          <Text style={st.note}>Google Calendar: </Text>
          {events.map(([kind, ms], i) => (
            <Text key={kind} style={st.note}>{i ? " · " : ""}<Text style={st.link} onPress={() => Linking.openURL(google(kind, ms, place))} testID={`sun-calendar-google-${tid(kind)}`}
              accessibilityRole="link" accessibilityLabel={`add ${kind} to Google Calendar`} accessibilityHint="opens in your browser" suppressHighlighting>{kind}</Text></Text>
          ))}
        </View>
        <Text style={st.note}>no sign-in; nothing is sent to us</Text>
        <Btn soft label="close" onPress={() => setOpen(false)} testID="sun-calendar-close" />
      </Sheet>
    </View>
  );
};

const useStyles = makeStyles((c) => ({
  sub: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", color: "rgba(255,220,190,0.8)" },
  time: { fontFamily: fonts.sans, fontSize: 17, color: "rgba(229,231,235,0.85)" },
  b: { fontFamily: fonts.sansHeavy, color: c.pearl },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  note: { fontFamily: fonts.sans, fontSize: 12, color: "rgba(229,231,235,0.6)" },
  link: { fontFamily: fonts.sans, fontSize: 14, color: c.amber, textDecorationLine: "underline", paddingVertical: 10, paddingHorizontal: 4 },
}));
