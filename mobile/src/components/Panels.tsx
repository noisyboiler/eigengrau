import { Linking, Text } from "react-native";
import { OWNER_EMAIL } from "@/src/data";
import { fonts, makeStyles } from "@/src/theme";
import { LinkText, P, Sheet } from "./ui";

const H3 = ({ children }: { children: string }) => {
  const st = useStyles();
  return <Text style={st.h3}>{children}</Text>;
};

// Legal.js (Round 281): legal information (UK), app wording where the website says "site" or "browser".
// The app has no accounts, sign-in, payments, donations, advertising or analytics.
export const LegalPanel = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const st = useStyles();
  const mail = <Text style={st.a} onPress={() => Linking.openURL(`mailto:${OWNER_EMAIL}`)} testID="legal-email-link">{OWNER_EMAIL}</Text>;
  return (
    <Sheet open={open} onClose={onClose} title="legal & privacy" testID="legal-panel">
      <H3>Who runs this app</H3>
      <P>Eigengrau (eigengrau.life) is a voluntary sleep health portal, run as a personal, non-commercial project from the United Kingdom. It is free to use: it takes no donations or payments and carries no advertising. For any question, request or complaint, email {mail}.</P>
      <H3>Not medical advice</H3>
      <P>Eigengrau is an artistic experience, not a medical service. If sleep problems are affecting your life, speak to your GP or visit the NHS pages linked in each mode. In an emergency call 999, or 111 for urgent advice.</P>
      <H3>Light and sound</H3>
      <P>Some modes use flashing light, sudden sounds and screen shake. Flashing is kept at or below 3 flashes per second, but if you have photosensitive epilepsy or feel unwell, stop using the app. Choosing another mode stops one at once, and pause effects and noise silences all sound.</P>
      <H3>Privacy</H3>
      <P>This app follows UK GDPR and the Data Protection Act 2018. It collects very little:</P>
      <P>• <Text style={st.b}>Settings on your phone</Text>: choices like your sleep countdown length, alarm time and rise length, cycle through zones pace, pause effects and noise and the location used to place the sun and moon (only if you allow it; otherwise your timezone is used) are saved only on your own phone and are not sent to us.</P>
      <P>• <Text style={st.b}>Paintings</Text>: some modes load their paintings from eigengrau.life. As with any web request, your phone&apos;s IP address reaches the site&apos;s hosting; it is not used to identify you.</P>
      <P>The app uses no analytics, tracking or cookies of its own. There are no accounts or sign-in, no payments, no advertising, and your data is never sold. You can ask to see, correct or delete your data, or object to its use, by emailing {mail}. If you are unhappy with how your data is handled, you can complain to the Information Commissioner&apos;s Office at <LinkText label="ico.org.uk" url="https://ico.org.uk" testID="legal-ico-link" style={st.a} />.</P>
      <H3>Content</H3>
      <P>The visuals and music are made for Eigengrau, apart from a few free (CC0) sound recordings. Links to other sites, such as the NHS and the charities shown under the about text, are provided for information; we are not responsible for their content.</P>
      <P style={st.soft}>Last updated December 2026.</P>
    </Sheet>
  );
};

const useStyles = makeStyles((c) => ({
  soft: { opacity: 0.85 },
  b: { fontFamily: fonts.sansHeavy, color: "#fff" },
  a: { color: c.amber, textDecorationLine: "underline" },
  h3: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 1.4, textTransform: "uppercase", color: "rgba(201,184,255,0.85)", marginTop: 10 },
}));
