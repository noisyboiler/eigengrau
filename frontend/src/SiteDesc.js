import { useState } from "react";

const roll = () => ({
  left: `${10 + Math.random() * 80}%`,
  top: `${10 + Math.random() * 80}%`,
  color: `hsla(${Math.floor(Math.random() * 360)}, ${50 + Math.floor(Math.random() * 40)}%, ${60 + Math.floor(Math.random() * 25)}%, 0.8)`,
});

export const SiteDesc = () => {
  const [style, setStyle] = useState(roll);
  return (
    <p className="site-desc" style={style} onAnimationIteration={() => setStyle(roll())} data-testid="eigengrau-description">
      the colours of closed eyes
    </p>
  );
};
