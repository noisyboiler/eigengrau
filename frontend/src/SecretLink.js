import { useEffect, useRef, useState } from "react";

export const SECRET_URL = "https://acidtechnoradio.dance";
const WORD = "acid";

export const useSecret = () => {
  const [open, setOpen] = useState(false);
  const typed = useRef("");
  const taps = useRef([]);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 10000);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.length !== 1) return;
      typed.current = (typed.current + e.key.toLowerCase()).slice(-WORD.length);
      if (typed.current === WORD) setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tapLogo = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      setOpen(true);
    }
  };

  return { open, tapLogo, close: () => setOpen(false) };
};

export const SecretLink = ({ onClose }) => (
  <a className="secret-link" href={SECRET_URL} target="_blank" rel="noopener noreferrer" onClick={onClose} data-testid="secret-link">
    <span className="secret-kicker">you found it</span>
    <span className="secret-title">acid techno radio</span>
    <span className="secret-url">acidtechnoradio.dance ↗</span>
  </a>
);
