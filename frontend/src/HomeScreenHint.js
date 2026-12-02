import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

const KEY = "sleep-site-a2hs-dismissed";

const isIosSafari = () => {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV/.test(ua);
};
const installed = () => navigator.standalone === true || window.matchMedia?.("(display-mode: standalone), (display-mode: fullscreen)").matches;

// Round 222: a gentle "add to home screen" hint for iPhone and iPad Safari visitors only
export const HomeScreenHint = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).has("a2hs");
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }
    if (!forced && (dismissed || installed() || !isIosSafari())) return;
    const t = setTimeout(() => setShow(true), 8000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  const close = () => { setShow(false); try { localStorage.setItem(KEY, "1"); } catch { /* private mode */ } };
  return (
    <aside className="a2hs-hint" role="note" aria-label="Add Eigengrau to your home screen" data-testid="a2hs-hint">
      <p data-testid="a2hs-text">
        Keep Eigengrau close: tap <Share size={13} aria-label="Share" className="a2hs-share" /> Share, then <b>Add to Home Screen</b>. It will open full screen with its own icon.
      </p>
      <button type="button" className="a2hs-close" onClick={close} aria-label="Dismiss" data-testid="a2hs-dismiss"><X size={14} /></button>
    </aside>
  );
};
