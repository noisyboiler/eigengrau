import { useEffect, useRef, useState } from "react";
import { loadVolume, setVolume } from "@/audio";
import { Slider } from "@/components/ui/slider";

// Round 333: links only; nothing from Audible or Nosy Crow is copied or embedded
const LINKS = [
  { id: "audible", name: "Audible", note: "bedtime stories and sleep", href: "https://www.audible.co.uk/ep/sleep-for-members" },
  { id: "nosy-crow", name: "Nosy Crow", note: "Stories Aloud, free", href: "https://nosycrow.com/stories-aloud-free-audiobooks/" },
];

export const StoryBook = () => {
  const [open, setOpen] = useState(false);
  const [vol, setVol] = useState(() => Math.round(loadVolume() * 100));
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const change = ([v]) => { setVol(v); setVolume(v / 100); };
  return (
    <div ref={ref} className="story-book" data-testid="story-book">
      <button type="button" className="ml-item now-sleep-link story-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        title="story book: links to Audible and Nosy Crow stories, and a volume slider for Eigengrau's own sound"
        aria-label="story book: links to Audible and Nosy Crow stories, and a volume slider for Eigengrau's own sound" data-testid="story-book-button">
        <span className="ml-dot" /><span className="ns-sleep story-word">story book</span>
      </button>
      {open && (
        <div className="awake-panel story-panel" role="group" aria-label="story book" data-testid="story-book-panel">
          <span className="awake-sub">listen to a story</span>
          {LINKS.map((l) => (
            <a key={l.id} className="story-a" href={l.href} target="_blank" rel="noopener noreferrer" data-testid={`story-link-${l.id}`}>
              {l.name} <span className="story-note">{l.note}</span>
            </a>
          ))}
          <span className="awake-sub story-vol-label">eigengrau volume <b data-testid="story-volume-value">{vol}%</b></span>
          <Slider className="awake-slider" min={0} max={100} step={1} value={[vol]} onValueChange={change}
            aria-label="Eigengrau volume" data-testid="story-volume-slider" />
          <span className="story-note">opens in a new tab; turn Eigengrau down to play under a story</span>
          <button type="button" className="story-close" onClick={() => setOpen(false)} aria-label="close story book" data-testid="story-book-close">close</button>
        </div>
      )}
    </div>
  );
};
