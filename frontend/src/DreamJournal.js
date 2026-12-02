import { useState } from "react";
import { ImageDown } from "lucide-react";

// Round 220: Dream Journal: save the current dreamscape as a postcard image
const save = () => {
  const src = document.querySelector('[data-testid="canvas-experience"]');
  if (!src) return;
  const c = document.createElement("canvas");
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const d = new Date();
  const size = Math.max(14, Math.round(c.width / 70));
  ctx.font = `italic ${size}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(230,222,250,0.6)";
  ctx.fillText(`eigengrau · a dream, ${d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`, c.width - size * 1.5, c.height - size * 1.5);
  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `eigengrau-dream-${d.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.png` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.__dreamSaved = (window.__dreamSaved || 0) + 1;
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, "image/png");
};

export const DreamJournal = () => {
  const [saved, setSaved] = useState(false);
  return (
    <button type="button" className="dream-journal" data-saved={saved} onClick={() => { save(); setSaved(true); setTimeout(() => setSaved(false), 2500); }}
      aria-label="Keep this dream: save the current dreamscape as an image" data-testid="dream-journal-button">
      <ImageDown size={15} /><span data-testid="dream-journal-label">{saved ? "kept" : "keep this dream"}</span>
    </button>
  );
};
