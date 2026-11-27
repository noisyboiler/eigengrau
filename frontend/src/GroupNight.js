import { useCallback, useEffect, useState } from "react";
import { setGroupSound } from "@/audio";

export const useGroupNight = () => {
  const [group, setGroup] = useState(false);
  const toggle = useCallback(() => setGroup((g) => !g), []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.("input, textarea, [contenteditable]") || document.querySelector('[role="dialog"]')) return;
      if (e.key === "g" || e.key === "G") toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  useEffect(() => { setGroupSound(group); }, [group]);
  return [group, toggle];
};

export const GroupNightButton = ({ onClick }) => (
  <button className="fs-link" onClick={(e) => { e.currentTarget.blur(); onClick(); }} data-testid="group-night-button">group night</button>
);

export const GroupHint = ({ group }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!group) return setShow(false);
    setShow(true);
    const t = setTimeout(() => setShow(false), 5000);
    return () => clearTimeout(t);
  }, [group]);
  return show ? (
    <p className="group-hint" data-testid="group-night-hint">group night · Esc stop / start · G show controls</p>
  ) : null;
};
