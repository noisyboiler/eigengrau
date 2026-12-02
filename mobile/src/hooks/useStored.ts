import { useCallback, useEffect, useRef, useState } from "react";
import { storage } from "@/src/utils/storage";

// like the website's localStorage settings: same keys, saved on the phone
export function useStored<T extends string | number | boolean>(key: string, initial: T, valid?: (v: T) => boolean) {
  const [v, setV] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    storage.getItem(key, initial).then((s) => {
      if (s !== null && s !== undefined && typeof s === typeof initial && (!valid || valid(s as T))) setV(s as T);
      loaded.current = true;
    });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback((n: T | ((o: T) => T)) => {
    setV((o) => {
      const next = typeof n === "function" ? (n as (o: T) => T)(o) : n;
      storage.setItem(key, next);
      return next;
    });
  }, [key]);
  return [v, set] as const;
}
