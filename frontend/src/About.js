import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const EMAIL = "noisyboiler@googlemail.com";
const SHOW_MS = 2500 + 10000 + 2500;

export const About = () => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!n) return;
    const t = setTimeout(() => setN(0), SHOW_MS);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <>
      <button type="button" className="help-link about-link" onClick={() => setN(Date.now())} data-testid="about-link">about</button>
      {n > 0 && createPortal(
        <div key={n} className="about-copy" role="status" data-testid="about-copy">
          <p>
            Eigengrau is a quiet, atmospheric experience for those who can't sleep. It's somewhere between an interactive art piece, a companion for late nights, and a realisation. Email{" "}
            <a href={`mailto:${EMAIL}`} data-testid="about-email-link">{EMAIL}</a> for more information.
          </p>
        </div>,
        document.body,
      )}
    </>
  );
};
