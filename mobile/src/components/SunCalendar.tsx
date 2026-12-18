// Round 339/343 (website SunCalendar.js): "add sunset & sunrise to calendar" in options. It offers the next sunset and the
// sunrise after it, from the sundial's own source (the phone's location if allowed, otherwise the timezone city), as one
// calendar file (shared to Calendar, Outlook, Files or any app; on the web it downloads) or as Google Calendar links in the
// browser. No sign-in, no calendar permission, nothing sent anywhere.
import { useState } from "react";
import { Linking, Platform, Text, View } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { TZ_CITY, nextSunPair, usingLocation } from "@/src/hooks/useSky";
import { Btn, ModeItem, P, Sheet } from "@/src/components/ui";
import { fonts, makeStyles } from "@/src/theme";

const EVENT_MS = 15 * 60000;
const FILE = "eigengrau-sunset-sunrise.ics";
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
const placeName = () => (usingLocation() ? "your location" : TZ_CITY);
const vevent = (kind: string, ms: number, place: string) => [
  "BEGIN:VEVENT", `UID:${kind}-${stamp(ms)}@eigengrau.life`, `DTSTAMP:${stamp(Date.now())}`,
  `DTSTART:${stamp(ms)}`, `DTEND:${stamp(ms + EVENT_MS)}`, `SUMMARY:${kind} · eigengrau`,
  `DESCRIPTION:${esc(`${kind} at ${place}, from the eigengrau.life sundial.`)}`, `LOCATION:${esc(place)}`, "TRANSP:TRANSPARENT", "END:VEVENT",
];
export const sunIcs = (pair: { set: number; rise: number }, place: string) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//eigengrau.life//sun//EN",
  "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...vevent("sunset", pair.set, place), ...vevent("sunrise", pair.rise, place), "END:VCALENDAR"].join("\r\n");
const google = (kind: string, ms: number, place: string) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${kind} · eigengrau`)}&dates=${stamp(ms)}/${stamp(ms + EVENT_MS)}&details=${encodeURIComponent(`${kind} at ${place}, from the eigengrau.life sundial.`)}`;
const fmt = (ms: number) => new Date(ms).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });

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
  const pair = open ? nextSunPair() : null;
  const place = placeName();
  const add = () => { if (pair) saveIcs(sunIcs(pair, place)).then(() => setErr(false), () => setErr(true)); };
  return (
    <View testID="sun-calendar">
      <ModeItem label="add sunset & sunrise to calendar" active={open} big={big} color="#c2510f" onPress={() => { setErr(false); setOpen(true); }}
        testID="sun-calendar-button" a11y="add sunset and sunrise to your calendar" />
      <Sheet open={open} onClose={() => setOpen(false)} title="sunset & sunrise" testID="sun-calendar-panel">
        {pair ? (
          <>
            <Text style={st.sub} testID="sun-calendar-place">from the sundial · {place}</Text>
            <Text style={st.time} testID="sun-calendar-sunset">sunset <Text style={st.b}>{fmt(pair.set)}</Text></Text>
            <Text style={st.time} testID="sun-calendar-sunrise">sunrise <Text style={st.b}>{fmt(pair.rise)}</Text></Text>
            <Btn label="add both: Apple, Outlook or any calendar" onPress={add} testID="sun-calendar-download" />
            {err && <P style={st.note} testID="sun-calendar-error">couldn&apos;t open the calendar file here; try the Google links</P>}
            <View style={st.row}>
              <Text style={st.note}>Google Calendar: </Text>
              <Text style={st.link} onPress={() => Linking.openURL(google("sunset", pair.set, place))} testID="sun-calendar-google-sunset" accessibilityRole="link"
                accessibilityLabel="add sunset to Google Calendar" accessibilityHint="opens in your browser" suppressHighlighting>sunset</Text>
              <Text style={st.note}> · </Text>
              <Text style={st.link} onPress={() => Linking.openURL(google("sunrise", pair.rise, place))} testID="sun-calendar-google-sunrise" accessibilityRole="link"
                accessibilityLabel="add sunrise to Google Calendar" accessibilityHint="opens in your browser" suppressHighlighting>sunrise</Text>
            </View>
            <Text style={st.note}>no sign-in; nothing is sent to us</Text>
          </>
        ) : <Text style={st.sub} testID="sun-calendar-none">no sunset or sunrise here in the next few days</Text>}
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
