import { useEffect, useState } from "react";

export const useSecret = () => {
  const [open, setOpen] = useState(false);
  const [raving, setRaving] = useState(false);
  const [hits, setHits] = useState(0);
  const reveal = () => { setOpen(true); setRaving(true); setHits((h) => h + 1); };

  useEffect(() => {
    if (!hits) return;
    const a = setTimeout(() => setOpen(false), 10000);
    const b = setTimeout(() => setRaving(false), 8000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [hits]);

  return { open, raving, hits, reveal, close: () => setOpen(false), calm: () => { setOpen(false); setRaving(false); } };
};
