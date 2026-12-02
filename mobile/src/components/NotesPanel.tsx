import { useEffect, useState } from "react";
import { Linking, Text, TextInput, View } from "react-native";
import { api } from "@/src/api";
import { loginWithGoogle, type User } from "@/src/hooks/useAuth";
import { fonts, makeStyles } from "@/src/theme";
import { Btn, P, Sheet } from "./ui";

type Note = { id: string; text: string; approved?: boolean };

const Support = () => {
  const st = useStyles();
  return (
    <View style={st.support} testID="notes-support">
      <P>Thank you for telling us. That sounds really heavy, and you deserve to be heard by a real person tonight. This note will stay private.</P>
      <P><Text style={st.b}>Samaritans</Text>: call <Text style={st.a} onPress={() => Linking.openURL("tel:116123")} testID="notes-samaritans-link">116 123</Text>, free, any time, day or night.</P>
      <P>You can also call <Text style={st.a} onPress={() => Linking.openURL("tel:111")} testID="notes-nhs111-link">NHS 111</Text> or visit <Text style={st.a} onPress={() => Linking.openURL("https://111.nhs.uk/")}>111.nhs.uk</Text>. If you are in danger right now, call <Text style={st.a} onPress={() => Linking.openURL("tel:999")} testID="notes-999-link">999</Text>.</P>
    </View>
  );
};

const Owner = ({ user, onUser }: { user: User; onUser: (u: User) => void }) => {
  const st = useStyles();
  const [list, setList] = useState<Note[] | null>(null);
  useEffect(() => {
    if (!user) return;
    api("/notes/manage").then((r) => (r.ok ? r.json() : null)).then(setList).catch(() => {});
  }, [user]);
  const approve = async (id: string) => {
    const r = await api(`/notes/${id}/approve`, { method: "POST" });
    if (r.ok) setList((l) => (l || []).map((n) => (n.id === id ? { ...n, approved: true } : n)));
  };
  const remove = async (id: string) => {
    const r = await api(`/notes/${id}`, { method: "DELETE" });
    if (r.ok) setList((l) => (l || []).filter((n) => n.id !== id));
  };
  if (!user) return <Text style={st.ownerLink} onPress={() => loginWithGoogle(onUser)} testID="notes-owner-signin">site owner? sign in to look after notes</Text>;
  if (!list) return null;
  return (
    <View style={st.manage} testID="notes-manage">
      <Text style={st.h3}>look after notes ({list.filter((n) => !n.approved).length} waiting, {list.length} in all)</Text>
      {list.map((n) => (
        <View key={n.id} style={st.row} testID={`notes-manage-item-${n.id}`}>
          <Text style={st.noteText}>{n.approved ? "" : <Text style={st.waiting}>waiting · </Text>}{n.text}</Text>
          <View style={st.actions}>
            {!n.approved && <Btn label="approve" onPress={() => approve(n.id)} testID={`notes-approve-${n.id}`} />}
            <Btn soft label="remove" onPress={() => remove(n.id)} testID={`notes-remove-${n.id}`} />
          </View>
        </View>
      ))}
    </View>
  );
};

// NightNotes.js: one anonymous line about your night, held until the owner has read it
export const NotesPanel = ({ open, onClose, user, onUser, onSent }: { open: boolean; onClose: () => void; user: User; onUser: (u: User) => void; onSent: (n: Note) => void }) => {
  const st = useStyles();
  const [text, setText] = useState("");
  const [res, setRes] = useState<{ status: string; reason?: string; note?: Note } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setRes(null); }, [open]);
  const send = async () => {
    setBusy(true);
    const r = await api("/notes", { method: "POST", body: JSON.stringify({ text }) }).catch(() => null);
    const d = r && r.ok ? await r.json() : { status: "blocked", reason: "that did not send; please try again" };
    setBusy(false);
    setRes(d);
    if (d.status === "held" || d.status === "support") setText("");
    if (d.status === "ok" && d.note) onSent(d.note);
  };
  return (
    <Sheet open={open} onClose={onClose} title="night notes" testID="notes-panel">
      <P>Leave one line about your night. It is anonymous. Once it has been read, it will drift quietly through Eigengrau for others who are awake too.</P>
      {res?.status === "support" ? (
        <>
          <Support />
          <Text style={st.ownerLink} onPress={() => setRes(null)} testID="notes-write-another">write a different note</Text>
        </>
      ) : (
        <View style={st.form}>
          <TextInput style={st.input} maxLength={140} value={text} onChangeText={(v) => { setText(v); setRes(null); }} placeholder="3am again. the fridge is humming a song."
            placeholderTextColor="rgba(255,243,228,0.4)" testID="notes-input" returnKeyType="send" onSubmitEditing={() => text.trim().length >= 2 && !busy && send()} />
          <View style={st.notesRow}>
            <Text style={st.count} testID="notes-count">{text.length}/140</Text>
            <Btn label="let it drift" onPress={send} disabled={busy || text.trim().length < 2} testID="notes-submit" />
          </View>
          {res?.status === "held" && <P style={st.msg} testID="notes-ok">Thank you. Your note will drift through Eigengrau once it has been read.</P>}
          {res?.status === "blocked" && <P style={[st.msg, st.err]} testID="notes-error">{res.reason}</P>}
        </View>
      )}
      <Text style={st.small}>No links, emails or phone numbers, and please keep it kind.</Text>
      <Owner user={user} onUser={onUser} />
    </Sheet>
  );
};

const useStyles = makeStyles((c) => ({
  support: { gap: 6, padding: 12, borderRadius: 12, backgroundColor: "rgba(253,230,138,0.06)", borderWidth: 1, borderColor: "rgba(253,230,138,0.2)" },
  b: { fontFamily: fonts.sansHeavy, color: "#fff" },
  a: { color: c.amber, textDecorationLine: "underline" },
  ownerLink: { fontFamily: fonts.sans, fontSize: 12, color: c.faint, textDecorationLine: "underline", marginTop: 6, paddingVertical: 8 },
  manage: { gap: 10, marginTop: 8 },
  h3: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 1.4, textTransform: "uppercase", color: "rgba(201,184,255,0.85)" },
  row: { gap: 6, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.divider },
  noteText: { fontFamily: fonts.sans, fontSize: 14, color: c.onSurfaceSecondary },
  waiting: { fontStyle: "italic", color: c.amber },
  actions: { flexDirection: "row", gap: 8 },
  form: { gap: 10 },
  input: { fontFamily: fonts.sans, fontSize: 15, color: c.inputText, backgroundColor: c.inputBg, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12, minHeight: 46 },
  notesRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  count: { fontFamily: fonts.sans, fontSize: 12, color: c.faint },
  msg: { color: c.amber },
  err: { color: c.error },
  small: { fontFamily: fonts.sans, fontSize: 12, color: c.faint },
}));
