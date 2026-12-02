import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Feather, X } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";
import { api, loginWithGoogle } from "@/auth";

const rand = (a, b) => a + Math.random() * (b - a);

// Round 211: notes from all visitors drift slowly and faintly through Eigengrau
export const NotesDrift = ({ show }) => {
  const [notes, setNotes] = useState([]);
  const [live, setLive] = useState([]);
  const i = useRef(0);
  const fresh = useRef([]);
  useEffect(() => {
    if (!show) return;
    const load = () => api("/notes").then((r) => (r.ok ? r.json() : [])).then(setNotes).catch(() => {});
    load();
    const id = setInterval(load, 5 * 60000);
    // a note just written drifts next, then joins the cycle
    const mine = (e) => { fresh.current.push(e.detail); setNotes((n) => [e.detail, ...n]); };
    window.addEventListener("notes:new", mine);
    return () => { clearInterval(id); window.removeEventListener("notes:new", mine); };
  }, [show]);
  useEffect(() => {
    if (!show || !notes.length) { setLive([]); return; }
    let t;
    const next = () => {
      const n = fresh.current.shift() || notes[i.current++ % notes.length];
      const dur = rand(38, 52) * (window.__notesScale || 1);
      setLive((l) => [...l.slice(-2), { key: `${n.id}-${Date.now()}`, text: n.text, top: rand(14, 72), dir: Math.random() < 0.5 ? 1 : -1, dur }]);
      t = setTimeout(next, rand(13, 19) * 1000 * (window.__notesScale || 1));
    };
    t = setTimeout(next, 3000);
    return () => clearTimeout(t);
  }, [show, notes]);
  if (!show) return null;
  return (
    <div className="notes-drift" aria-hidden="true" data-testid="notes-drift">
      {live.map((n) => (
        <span key={n.key} className="night-note" data-testid="night-note"
          style={{ top: `${n.top}%`, animationDuration: `${n.dur}s`, "--dir": n.dir }}
          onAnimationEnd={() => setLive((l) => l.filter((x) => x.key !== n.key))}>{n.text}</span>
      ))}
    </div>
  );
};

const Support = () => (
  <div className="notes-support" data-testid="notes-support">
    <p>Thank you for telling us. That sounds really heavy, and you deserve to be heard by a real person tonight. This note will stay private.</p>
    <p><b>Samaritans</b>: call <a href="tel:116123" data-testid="notes-samaritans-link">116 123</a>, free, any time, day or night.</p>
    <p>You can also call <a href="tel:111" data-testid="notes-nhs111-link">NHS 111</a> or visit <a href="https://111.nhs.uk/" target="_blank" rel="noopener noreferrer">111.nhs.uk</a>. If you are in danger right now, call <a href="tel:999" data-testid="notes-999-link">999</a>.</p>
  </div>
);

const Owner = ({ user }) => {
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!user) return;
    api("/notes/manage").then((r) => (r.ok ? r.json() : null)).then(setList).catch(() => {});
  }, [user]);
  const approve = async (id) => {
    const r = await api(`/notes/${id}/approve`, { method: "POST" });
    if (r.ok) setList((l) => l.map((n) => (n.id === id ? { ...n, approved: true } : n)));
  };
  const remove = async (id) => {
    const r = await api(`/notes/${id}`, { method: "DELETE" });
    if (r.ok) setList((l) => l.filter((n) => n.id !== id));
  };
  if (!user) return <button type="button" className="notes-owner-link" onClick={loginWithGoogle} data-testid="notes-owner-signin">site owner? sign in to look after notes</button>;
  if (!list) return null;
  return (
    <div className="notes-manage" data-testid="notes-manage">
      <h3>look after notes ({list.filter((n) => !n.approved).length} waiting, {list.length} in all)</h3>
      <ul>
        {list.map((n) => (
          <li key={n.id} data-testid={`notes-manage-item-${n.id}`} data-approved={n.approved}>
            <span>{n.approved ? "" : <em className="notes-waiting">waiting · </em>}{n.text}</span>
            {!n.approved && <button type="button" className="guide-btn" onClick={() => approve(n.id)} data-testid={`notes-approve-${n.id}`}>approve</button>}
            <button type="button" className="guide-btn" onClick={() => remove(n.id)} data-testid={`notes-remove-${n.id}`}>remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const NotesPanel = ({ open, onClose, user }) => {
  const [text, setText] = useState("");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    setRes(null);
    window.__modals = (window.__modals || 0) + 1;
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); close.current(); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__modals -= 1; }, 0); };
  }, [open]);
  if (!open) return null;
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    const r = await api("/notes", { method: "POST", body: JSON.stringify({ text }) }).catch(() => null);
    const d = r && r.ok ? await r.json() : { status: "blocked", reason: "that did not send; please try again" };
    setBusy(false);
    setRes(d);
    if (d.status === "held") setText("");
    if (d.status === "support") setText("");
  };
  return createPortal(
    <div className="legal-backdrop" onClick={onClose} data-testid="notes-backdrop">
      <section className="legal-panel notes-panel" role="dialog" aria-modal="true" aria-label="Night notes" onClick={(e) => e.stopPropagation()} data-testid="notes-panel">
        <button type="button" className="legal-close" onClick={onClose} aria-label="Close" data-testid="notes-close-button"><X size={16} /></button>
        <h2>night notes</h2>
        <p>Leave one line about your night. It is anonymous. Once it has been read, it will drift quietly through Eigengrau for others who are awake too.</p>
        {res?.status === "support" ? (
          <>
            <Support />
            <button type="button" className="notes-owner-link" onClick={() => setRes(null)} data-testid="notes-write-another">write a different note</button>
          </>
        ) : (
          <form onSubmit={send} className="notes-form">
            <input className="kind-input" maxLength={140} value={text} onChange={(e) => { setText(e.target.value); setRes(null); }}
              placeholder="3am again. the fridge is humming a song." aria-label="Your note" data-testid="notes-input" />
            <div className="notes-row">
              <span className="notes-count" data-testid="notes-count">{text.length}/140</span>
              <button type="submit" className="guide-btn" disabled={busy || text.trim().length < 2} data-testid="notes-submit">let it drift</button>
            </div>
            {res?.status === "held" && <p className="notes-msg" data-testid="notes-ok">Thank you. Your note will drift through Eigengrau once it has been read.</p>}
            {res?.status === "blocked" && <p className="notes-msg notes-err" role="alert" data-testid="notes-error">{res.reason}</p>}
          </form>
        )}
        <p className="notes-small">No links, emails or phone numbers, and please keep it kind.</p>
        <Owner user={user} />
      </section>
    </div>,
    document.body,
  );
};

export const NotesChip = ({ onOpen }) => (
  <AudioToggle on={false} onClick={onOpen} testId="notes-button" ariaLabel="Night notes: leave one anonymous line about your night" icon={<Feather size={14} />} label="night notes" />
);
