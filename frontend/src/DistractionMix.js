import { useEffect, useReducer, useRef, useState } from "react";
import { NOISES, store, setMix, setFade, fadeMs } from "@/distractionSounds";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const LABEL = { rain: "rain", cafe: "café", traffic: "traffic", fan: "fan", waves: "waves", fire: "fire" };

// Round 335: the distraction mix panel: four noise sliders and the 30 minute sleep fade switch
export const DistractionMix = () => {
  const [open, setOpen] = useState(false);
  const [, redraw] = useReducer((x) => x + 1, 0);
  const ref = useRef(null);
  useEffect(() => { store.subs.add(redraw); const id = setInterval(redraw, 1000); return () => { store.subs.delete(redraw); clearInterval(id); }; }, []);
  // the sleepless list steps aside while the mix is open, so the two never overlap
  useEffect(() => { document.documentElement.toggleAttribute("data-dmix-open", open); return () => document.documentElement.removeAttribute("data-dmix-open"); }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const left = store.startedAt ? Math.max(0, fadeMs() - (Date.now() - store.startedAt)) : fadeMs();
  const mins = Math.ceil(left / 60000);
  return (
    <div ref={ref} className="dmix" data-testid="distraction-mix">
      <button type="button" className="help-link dmix-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label="mix: turn each Distraction noise up or down, and the 30 minute sleep fade" data-testid="distraction-mix-button">mix</button>
      {open && (
        <div className="awake-panel dmix-panel" role="group" aria-label="Distraction mix" data-testid="distraction-mix-panel">
          {NOISES.map((n) => (
            <label key={n} className="dmix-row">
              <span className="awake-sub">{LABEL[n]} <b data-testid={`mix-value-${n}`}>{store.mix[n] ? `${store.mix[n] * 2}%` : "off"}</b></span>
              <Slider className="awake-slider" min={0} max={100} step={1} value={[store.mix[n]]} onValueChange={([v]) => setMix(n, v)}
                aria-label={`${LABEL[n]} volume`} data-testid={`mix-slider-${n}`} />
            </label>
          ))}
          <div className="dmix-fade">
            <Switch checked={store.fade} onCheckedChange={setFade} aria-label="sleep fade: soften every Distraction noise to silence over 30 minutes" data-testid="mix-fade-switch" />
            <span className="awake-sub" data-testid="mix-fade-status">
              {!store.fade ? "sleep fade off" : left > 0 ? `softening to silence, ${mins} min left` : "faded to silence"}
            </span>
          </div>
          <button type="button" className="story-close" onClick={() => setOpen(false)} aria-label="close the mix" data-testid="distraction-mix-close">close</button>
        </div>
      )}
    </div>
  );
};
