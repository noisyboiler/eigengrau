import { useEffect, useRef, useState } from "react";
import { api } from "@/src/api";
import type { User } from "./useAuth";

// drip.js: settings live on the signed-in visitor's account; saves are debounced
export const SOUNDS: [string, string][] = [["tap", "dripping tap"], ["gutter", "rain off a gutter"], ["cave", "cave drip"], ["rain", "light rain drops"]];
export type DripS = { sound: string; interval: number; variation: number; volume: number; fade_after: number };
export const DEFAULTS: DripS = { sound: "tap", interval: 4, variation: 0.3, volume: 0.6, fade_after: 0 };

export const useDripSettings = (user: User) => {
  const [s, setS] = useState<DripS>(DEFAULTS);
  const [saved, setSaved] = useState(true);
  const loaded = useRef(false);
  const fromServer = useRef(false);
  useEffect(() => {
    loaded.current = false;
    if (!user) { setS(DEFAULTS); return; }
    api("/drip").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) { fromServer.current = true; setS(d); } loaded.current = true; }).catch(() => {});
  }, [user]);
  useEffect(() => {
    if (fromServer.current) { fromServer.current = false; return; }
    if (!user || !loaded.current) return;
    setSaved(false);
    const t = setTimeout(() => {
      api("/drip", { method: "PUT", body: JSON.stringify(s) }).then((r) => setSaved(r.ok)).catch(() => {});
    }, 600);
    return () => clearTimeout(t);
  }, [s, user]);
  return { s, set: (k: keyof DripS, v: string | number) => setS((o) => ({ ...o, [k]: v })), saved };
};

// VisitorCount.js: anonymous "sleepless souls here now"
const visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36);
export const useVisitorCount = () => {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const ping = () => api("/presence/ping", { method: "POST", body: JSON.stringify({ id: visitorId }) })
      .then((r) => r.json()).then((j) => setCount(j.count)).catch(() => {});
    ping();
    const t = setInterval(ping, 20000);
    return () => clearInterval(t);
  }, []);
  return count;
};
