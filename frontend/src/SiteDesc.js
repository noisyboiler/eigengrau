import { useState } from "react";

const roll = () => ({
  left: `${22 + Math.random() * 56}%`,
  top: `${10 + Math.random() * 80}%`,
  color: `hsla(${Math.floor(Math.random() * 360)}, ${50 + Math.floor(Math.random() * 40)}%, ${60 + Math.floor(Math.random() * 25)}%, 0.8)`,
});

export const SiteDesc = () => {
  const [style, setStyle] = useState(roll);
  const [revealed, setRevealed] = useState(false);
  return (
    <button type="button" className={`site-desc${revealed ? " is-revealed" : ""}`} style={style} aria-label="we are the colours of closed eyes"
      onClick={() => setRevealed(true)}
      onAnimationIteration={() => setStyle(roll())}
      onAnimationEnd={() => { setRevealed(false); setStyle(roll()); }}
      data-testid="eigengrau-description">
      we are the colours of closed eyes
    </button>
  );
};
