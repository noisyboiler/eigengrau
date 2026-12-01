import { useEffect, useState } from "react";
import { PenLine } from "lucide-react";

const KEY = "sleep-site-kind-line";
export const DEFAULT_LINE = "The night is over. You made it. Be gentle with yourself today.";
const load = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };

// Round 203: visitors can write their own line for You Made It, kept for next morning
export const KindLine = () => {
  const [mine, setMine] = useState(load);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  useEffect(() => {
    if (!editing) return;
    window.__modals = (window.__modals || 0) + 1;
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); setEditing(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__modals -= 1; }, 0); };
  }, [editing]);
  const save = (v) => {
    const t = v.trim();
    try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* private mode */ }
    setMine(t);
    setEditing(false);
  };
  return (
    <div className="kind-line" data-editing={editing}>
      <p className="made-it-line" data-testid="made-it-line" data-own={!!mine}>{mine || DEFAULT_LINE}</p>
      {editing ? (
        <form className="kind-form" role="dialog" aria-label="Write your own line for next morning" data-testid="kind-line-form"
          onSubmit={(e) => { e.preventDefault(); save(draft); }}>
          <input className="kind-input" autoFocus maxLength={140} value={draft} onChange={(e) => setDraft(e.target.value)}
            placeholder="a kind line for next morning" aria-label="Your own line" data-testid="kind-line-input" />
          <div className="kind-actions">
            <button type="submit" className="kind-btn" data-testid="kind-line-save">keep it</button>
            {mine && <button type="button" className="kind-btn" onClick={() => save("")} data-testid="kind-line-reset">use the original</button>}
            <button type="button" className="kind-btn" onClick={() => setEditing(false)} data-testid="kind-line-cancel">cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="kind-btn kind-open" onClick={() => { setDraft(mine); setEditing(true); }} data-testid="kind-line-edit">
          <PenLine size={13} /> {mine ? "change your line" : "write your own line for next morning"}
        </button>
      )}
    </div>
  );
};
