import { useEffect } from "react";
import { AudioToggle } from "@/AudioToggle";
import { Move } from "lucide-react";

// Round 190: slowly drift the navigation around the screen, as a gentle distraction
// Round 208: only sleep, awake and more are on screen, so only they drift
const GROUPS = [
  [".title-stack > .now-sleep-link"],
  [".awake-corner"],
  [".corner-tl .more-button"],
  [".corner-tr > *"],
];
// moved with a group but not measured (the more panel follows its button)
const FOLLOW = { 2: [".corner-tl .more-panel"] };
const PAD = 8;
const SPEED = 14;

export const useDrift = (on) => {
  useEffect(() => {
    if (!on) return;
    const t0 = performance.now();
    let last = t0;
    const scale = window.__driftScale || 1;
    const live = GROUPS.map((sels, i) => ({ sels, off: [0, 0], ang: i * 2.1 + 0.4, ph: i * 1.3 }));
    let raf;
    const frame = (now) => {
      const dt = (Math.min(100, now - last) / 1000) * scale;
      last = now;
      const s = ((now - t0) / 1000) * scale;
      // a slow, steady glide (about 14 px/s), easing up from rest so nothing jumps
      const v = SPEED * Math.min(1, s / 5);
      const vw = window.innerWidth, vh = window.innerHeight;
      live.forEach((g) => {
        const els = g.sels.flatMap((q) => [...document.querySelectorAll(q)]);
        const box = els.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
        if (!box.length) return;
        // the group's resting box, without the current drift
        const L = Math.min(...box.map((r) => r.left)) - g.off[0], R = Math.max(...box.map((r) => r.right)) - g.off[0];
        const T = Math.min(...box.map((r) => r.top)) - g.off[1], B = Math.max(...box.map((r) => r.bottom)) - g.off[1];
        const lim = [[Math.min(0, PAD - L), Math.max(0, vw - PAD - R)], [Math.min(0, PAD - T), Math.max(0, vh - PAD - B)]];
        g.ang += Math.sin(s * 0.11 + g.ph) * 0.35 * dt;
        const dir = [Math.cos(g.ang), Math.sin(g.ang)];
        g.off = g.off.map((o, a) => {
          const [lo, hi] = lim[a];
          let n = o + dir[a] * v * dt;
          // turn back softly at the screen edges
          if (n < lo || n > hi) {
            n = Math.max(lo, Math.min(hi, n));
            g.ang = a === 0 ? Math.PI - g.ang : -g.ang;
          }
          return n;
        });
        const tag = `${g.off[0].toFixed(1)}px ${g.off[1].toFixed(1)}px`;
        [...els, ...(FOLLOW[live.indexOf(g)] || []).flatMap((q) => [...document.querySelectorAll(q)])].forEach((e) => { e.style.translate = tag; });
      });
      window.__drift = live.map((g) => g.off.map(Math.round));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.__drift = null;
      // glide everything gently home
      [...GROUPS.flat(), ...Object.values(FOLLOW).flat()].forEach((q) => document.querySelectorAll(q).forEach((e) => {
        e.style.transition = `${getComputedStyle(e).transition}, translate 1.6s ease`;
        e.style.translate = "";
        setTimeout(() => { e.style.transition = ""; }, 1700);
      }));
      // re-measure the layout once everything is home
      setTimeout(() => window.dispatchEvent(new Event("resize")), 1750);
    };
  }, [on]);
};

export const DriftControl = ({ on, toggle }) => (
  <AudioToggle on={on} onClick={toggle} testId="drift-button" ariaLabel="Slowly drift the buttons around the screen" icon={<Move size={14} />} label="drift" />
);

export const DriftStop = ({ on, onStop }) => (on ? (
  <button type="button" className="drift-stop" onClick={onStop} data-testid="drift-stop-button">stop drifting</button>
) : null);
