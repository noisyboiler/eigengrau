import { useEffect, useRef, useState } from "react";
import { snakeRecord } from "@/modes";

const API = `${process.env.REACT_APP_BACKEND_URL}/api/snake/record`;

const useWorldRecord = (now) => {
  const [world, setWorld] = useState(0);
  const sent = useRef(0);
  useEffect(() => {
    const load = () => fetch(API).then((r) => r.json()).then((j) => setWorld(j.length || 0)).catch(() => {});
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (now <= world || now <= sent.current) return;
    const t = setTimeout(() => {
      sent.current = now;
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ length: now }) })
        .then((r) => r.json()).then((j) => setWorld(j.length || now)).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [now, world]);
  useEffect(() => () => {
    const best = window.__snakeLength || 0;
    if (best > sent.current) navigator.sendBeacon?.(API, new Blob([JSON.stringify({ length: best })], { type: "application/json" }));
  }, []);
  const onCrash = () => {
    const best = window.__snakeLastLength || 0;
    if (best > sent.current) {
      sent.current = best;
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ length: best }) })
        .then((r) => r.json()).then((j) => setWorld(j.length || best)).catch(() => {});
    }
  };
  useEffect(() => {
    window.addEventListener("snake-crash", onCrash);
    return () => window.removeEventListener("snake-crash", onCrash);
  });
  return Math.max(world, now);
};

export const SnakeScore = () => {
  const [now, setNow] = useState(0);
  const [record, setRecord] = useState(snakeRecord);
  const [fresh, setFresh] = useState(false);
  const world = useWorldRecord(now);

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
      <span className="ss-sep" />
      <span className="ss-label">world best</span>
      <span className="ss-num ss-world" data-testid="snake-world-record">{world}</span>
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
