import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Droplet, X } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";
import { loginWithGoogle } from "@/auth";
import { SOUNDS } from "@/drip";

const Slider = ({ id, label, value, min, max, step, onChange, show }) => (
  <label className="drip-row">
    <span>{label} <b data-testid={`${id}-value`}>{show(value)}</b></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} data-testid={id} />
  </label>
);

const Controls = ({ drip, on, setOn }) => (
  <>
    <div className="drip-sounds" role="radiogroup" aria-label="Drip sound">
      {SOUNDS.map(([id, name]) => (
        <button key={id} type="button" role="radio" aria-checked={drip.s.sound === id} data-active={drip.s.sound === id}
          onClick={() => drip.set("sound", id)} data-testid={`drip-sound-${id}`}>{name}</button>
      ))}
    </div>
    <Slider id="drip-interval" label="time between drops" value={drip.s.interval} min={0.5} max={20} step={0.5} onChange={(v) => drip.set("interval", v)} show={(v) => `${v}s`} />
    <Slider id="drip-variation" label="rhythm" value={drip.s.variation} min={0} max={1} step={0.05} onChange={(v) => drip.set("variation", v)}
      show={(v) => (v < 0.15 ? "steady" : v < 0.6 ? "gentle" : "loose")} />
    <Slider id="drip-volume" label="volume" value={drip.s.volume} min={0.1} max={1} step={0.05} onChange={(v) => drip.set("volume", v)} show={(v) => `${Math.round(v * 100)}%`} />
    <div className="drip-row">
      <span>fade to silence</span>
      <div className="drip-sounds drip-fade" role="radiogroup" aria-label="Fade out after">
        {[[0, "never"], [30, "after 30 min"], [60, "after 60 min"]].map(([m, name]) => (
          <button key={m} type="button" role="radio" aria-checked={drip.s.fade_after === m} data-active={drip.s.fade_after === m}
            onClick={() => drip.set("fade_after", m)} data-testid={`drip-fade-${m}`}>{name}</button>
        ))}
      </div>
    </div>
    <div className="guide-actions">
      <button type="button" className="guide-btn" onClick={() => setOn(!on)} data-testid="drip-play-button">{on ? "stop drip" : "start drip"}</button>
      <span className="drip-saved" data-testid="drip-saved-state">{drip.saved ? "saved to your account" : "saving…"}</span>
    </div>
  </>
);

export const DripPanel = ({ open, onClose, user, drip, on, setOn }) => {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    window.__modals = (window.__modals || 0) + 1;
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); close.current(); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__modals -= 1; }, 0); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="legal-backdrop" onClick={onClose} data-testid="drip-backdrop">
      <section className="legal-panel drip-panel" role="dialog" aria-modal="true" aria-label="Drip mode" onClick={(e) => e.stopPropagation()} data-testid="drip-panel">
        <button type="button" className="legal-close" onClick={onClose} aria-label="Close" data-testid="drip-close-button"><X size={16} /></button>
        <h2>drip mode</h2>
        <p>Slow, steady water drops over any mode. Choose the sound and how often it falls, until it matches the rhythm you need to drift off.</p>
        {user ? <Controls drip={drip} on={on} setOn={setOn} /> : (
          <>
            <p data-testid="drip-signin-text">Sign in with Google to choose your own drip sound and cadence. Your settings are saved to your account.</p>
            <div className="guide-actions"><button type="button" className="guide-btn" onClick={loginWithGoogle} data-testid="drip-login-button">sign in with Google</button></div>
          </>
        )}
      </section>
    </div>,
    document.body,
  );
};

export const DripChip = ({ on, onOpen }) => (
  <AudioToggle on={on} onClick={onOpen} testId="drip-button" ariaLabel="Drip mode: your own sleep sound and cadence" icon={<Droplet size={14} />} label="drip" />
);
