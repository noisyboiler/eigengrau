import { Linking, Text, View } from "react-native";
import { CHARITIES, GUIDE, nameOf, OWNER_EMAIL } from "@/src/data";
import { loginWithGoogle, type User } from "@/src/hooks/useAuth";
import { SOUNDS, type DripS } from "@/src/hooks/useAccount";
import { fonts, makeStyles } from "@/src/theme";
import { Btn, LinkText, P, Range, Sheet } from "./ui";

const total = GUIDE.reduce((a, s) => a + s.mins, 0);

export const GuideIntro = ({ open, onClose, onStart }: { open: boolean; onClose: () => void; onStart: () => void }) => {
  const st = useStyles();
  return (
    <Sheet open={open} onClose={onClose} title="guided night" testID="guide-panel">
      <P>A gentle journey of about {total} minutes, following the path a real sleepless night takes: lying awake, sleep paralysis, the sudden bang of exploding head syndrome, at last dreaming, and then the dawn chorus. Each part fades into the next on its own, and it rests on the dawn chorus at the end. Pick any mode or press morning modes to leave the guide at any time.</P>
      {GUIDE.map((s, i) => <P key={s.id} style={st.step}>{i + 1}. {nameOf(s.id)}</P>)}
      <P style={st.soft}>If you&apos;d like, you can support one of these charities helping people with sleep and mental health. This is completely optional.</P>
      <View style={st.wrap}>
        {CHARITIES.map(([name, href, id]) => <LinkText key={id} label={name} url={href} testID={`guide-${id}`} style={st.charity} />)}
      </View>
      <Btn label="start guided night" onPress={onStart} testID="guide-start-button" />
    </Sheet>
  );
};

const Choice = ({ items, value, onPick, prefix }: { items: [string | number, string][]; value: string | number; onPick: (v: any) => void; prefix: string }) => {
  const st = useStyles();
  return (
    <View style={st.wrap}>
      {items.map(([id, name]) => (
        <Text key={String(id)} onPress={() => onPick(id)} style={[st.choice, value === id && st.choiceOn]} testID={`${prefix}-${id}`} suppressHighlighting>{name}</Text>
      ))}
    </View>
  );
};

const Row = ({ label, value, children }: { label: string; value: string; children: React.ReactNode }) => {
  const st = useStyles();
  return (
    <View>
      <Text style={st.rowLabel}>{label} <Text style={st.b}>{value}</Text></Text>
      {children}
    </View>
  );
};

// DripPanel.js: slow, steady water drops over any mode, saved to the visitor's account
export const DripPanel = ({ open, onClose, user, onUser, drip, on, setOn }:
  { open: boolean; onClose: () => void; user: User; onUser: (u: User) => void; drip: { s: DripS; set: (k: keyof DripS, v: any) => void; saved: boolean }; on: boolean; setOn: (v: boolean) => void }) => {
  const st = useStyles();
  const s = drip.s;
  return (
    <Sheet open={open} onClose={onClose} title="drip mode" testID="drip-panel">
      <P>Slow, steady water drops over any mode. Choose the sound and how often it falls, until it matches the rhythm you need to drift off.</P>
      {user ? (
        <>
          <Choice items={SOUNDS} value={s.sound} onPick={(v) => drip.set("sound", v)} prefix="drip-sound" />
          <Row label="time between drops" value={`${s.interval}s`}><Range testID="drip-interval" value={s.interval} min={0.5} max={20} step={0.5} onChange={(v) => drip.set("interval", v)} /></Row>
          <Row label="rhythm" value={s.variation < 0.15 ? "steady" : s.variation < 0.6 ? "gentle" : "loose"}><Range testID="drip-variation" value={s.variation} min={0} max={1} step={0.05} onChange={(v) => drip.set("variation", +v.toFixed(2))} /></Row>
          <Row label="volume" value={`${Math.round(s.volume * 100)}%`}><Range testID="drip-volume" value={s.volume} min={0.1} max={1} step={0.05} onChange={(v) => drip.set("volume", +v.toFixed(2))} /></Row>
          <Text style={st.rowLabel}>fade to silence</Text>
          <Choice items={[[0, "never"], [30, "after 30 min"], [60, "after 60 min"]]} value={s.fade_after} onPick={(v) => drip.set("fade_after", v)} prefix="drip-fade" />
          <View style={st.actions}>
            <Btn label={on ? "stop drip" : "start drip"} onPress={() => setOn(!on)} testID="drip-play-button" />
            <Text style={st.saved} testID="drip-saved-state">{drip.saved ? "saved to your account" : "saving…"}</Text>
          </View>
        </>
      ) : (
        <>
          <P testID="drip-signin-text">Sign in with Google to choose your own drip sound and cadence. Your settings are saved to your account.</P>
          <Btn label="sign in with Google" onPress={() => loginWithGoogle(onUser)} testID="drip-login-button" />
        </>
      )}
    </Sheet>
  );
};

const H3 = ({ children }: { children: string }) => {
  const st = useStyles();
  return <Text style={st.h3}>{children}</Text>;
};

// Legal.js: legal information (UK), app wording where the website says "site" or "browser"
export const LegalPanel = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const st = useStyles();
  const mail = <Text style={st.a} onPress={() => Linking.openURL(`mailto:${OWNER_EMAIL}`)} testID="legal-email-link">{OWNER_EMAIL}</Text>;
  return (
    <Sheet open={open} onClose={onClose} title="legal & privacy" testID="legal-panel">
      <H3>Who runs this app</H3>
      <P>Eigengrau (eigengrau.life) is a personal, non-commercial project run from the United Kingdom. For any question, request or complaint, email {mail}.</P>
      <H3>Not medical advice</H3>
      <P>Eigengrau is an artistic experience, not a medical service. If sleep problems are affecting your life, speak to your GP or visit the NHS pages linked in each mode. In an emergency call 999, or 111 for urgent advice.</P>
      <H3>Light and sound</H3>
      <P>Some modes use flashing light, sudden sounds and screen shake. Flashing is kept at or below 3 flashes per second, but if you have photosensitive epilepsy or feel unwell, stop using the app. Morning modes stops a mode at once.</P>
      <H3>Privacy</H3>
      <P>This app follows UK GDPR and the Data Protection Act 2018. It collects:</P>
      <P>• <Text style={st.b}>Google sign-in</Text> (optional, for drip mode and looking after notes): your name, email address and profile picture, and a sign-in session that keeps you logged in.</P>
      <P>• <Text style={st.b}>Night notes</Text> (optional): the one anonymous line you choose to send.</P>
      <P>• <Text style={st.b}>Settings on your phone</Text>: choices like sun sync, moon sync, your timezone or location for sunrise, sleep length, wake alarm and cycle modes are saved only on your own phone and are not sent to us. Your location is used only on the phone to work out sunrise.</P>
      <P>• <Text style={st.b}>Visitor count</Text>: the &quot;sleepless souls here now&quot; number is anonymous.</P>
      <P>No advertising is used and your data is never sold. You can ask to see, correct or delete your data, or object to its use, by emailing {mail}. If you are unhappy with how your data is handled, you can complain to the Information Commissioner&apos;s Office at <LinkText label="ico.org.uk" url="https://ico.org.uk" testID="legal-ico-link" style={st.a} />.</P>
      <H3>Content</H3>
      <P>The visuals and music are made for Eigengrau, apart from a few free (CC0) sound recordings. Links to other sites, such as the NHS, are provided for information; we are not responsible for their content.</P>
      <P style={st.soft}>Last updated December 2026.</P>
    </Sheet>
  );
};

const useStyles = makeStyles((c) => ({
  step: { marginLeft: 6 },
  soft: { opacity: 0.85 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  charity: { color: c.amber, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: "rgba(253,230,138,0.4)", textDecorationLine: "none", fontSize: 13, overflow: "hidden" },
  choice: { fontFamily: fonts.sans, fontSize: 13, color: c.onSurfaceSecondary, paddingVertical: 9, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  choiceOn: { backgroundColor: c.gold, color: c.surface, borderColor: c.gold },
  rowLabel: { fontFamily: fonts.sans, fontSize: 13, color: c.onSurfaceSecondary, marginTop: 4 },
  b: { fontFamily: fonts.sansHeavy, color: "#fff" },
  a: { color: c.amber, textDecorationLine: "underline" },
  actions: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 },
  saved: { fontFamily: fonts.sans, fontSize: 12, color: c.faint },
  h3: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 1.4, textTransform: "uppercase", color: "rgba(201,184,255,0.85)", marginTop: 10 },
}));
