import { useEffect, useState } from "react";
import { snakeRecord } from "@/modes";

export const SnakeScore = () => {
  const [now, setNow] = useState(0);
  const [record, setRecord] = useState(snakeRecord);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(window.__snakeLength || 0), 250);
    let t;
    const onRecord = () => {
      setRecord(snakeRecord());
      setFresh(true);
      clearTimeout(t);
      t = setTimeout(() => setFresh(false), 2500);
    };
    window.addEventListener("snake-record", onRecord);
    return () => { clearInterval(id); clearTimeout(t); window.removeEventListener("snake-record", onRecord); };
  }, []);

  return (
    <div className="snake-score" data-fresh={fresh} data-testid="snake-score">
      <span className="ss-label">length</span>
      <span className="ss-num" data-testid="snake-length">{now}</span>
      <span className="ss-sep" />
      <span className="ss-label">{fresh ? "new record!" : "record"}</span>
      <span className="ss-num ss-record" data-testid="snake-record">{record}</span>
    </div>
  );
};

export const ScaryFlash = () => {
  const [hit, setHit] = useState(0);
  useEffect(() => {
    let t;
    const on = () => {
      setHit((h) => h + 1);
      clearTimeout(t);
      t = setTimeout(() => setHit(0), 1600);
    };
    window.addEventListener("scary-flash", on);
    return () => { clearTimeout(t); window.removeEventListener("scary-flash", on); };
  }, []);
  return hit ? <div key={hit} className="scary-flash" data-testid="scary-flash" aria-hidden="true" /> : null;
};
