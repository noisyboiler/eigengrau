import { useEffect, useRef } from "react";

const WORDS = ["acid"];

export const useHiddenTriggers = ({ onAcid }) => {
  const typed = useRef("");
  const handlers = useRef({});
  handlers.current = { acid: onAcid };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.length !== 1 || document.querySelector('[role="dialog"]')) return;
      typed.current = (typed.current + e.key.toLowerCase()).slice(-6);
      const word = WORDS.find((w) => typed.current.endsWith(w));
      if (word) {
        typed.current = "";
        handlers.current[word]();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
};
