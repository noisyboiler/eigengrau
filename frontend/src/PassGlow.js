import { useEffect, useState } from "react";

export const PassGlow = () => {
  const [pass, setPass] = useState(null);
  useEffect(() => {
    const on = (e) => setPass({ n: Date.now(), secs: e.detail.secs });
    window.addEventListener("train-pass", on);
    return () => window.removeEventListener("train-pass", on);
  }, []);
  return (
    <div key={pass?.n ?? 0} className={`pass-glow${pass ? " is-passing" : ""}`}
      style={pass ? { "--pass-secs": `${pass.secs}s` } : undefined}
      onAnimationEnd={() => setPass(null)} data-testid="pass-glow" data-passing={!!pass} />
  );
};
