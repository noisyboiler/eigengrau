import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const EMAIL = "noisyboiler@googlemail.com";
const mail = <a href={`mailto:${EMAIL}`} data-testid="legal-email-link">{EMAIL}</a>;

// Round 187: legal information (UK), opened from the footer
const Sections = () => (
  <>
    <h3>Who runs this site</h3>
    <p>Eigengrau (eigengrau.life) is a personal, non-commercial project run from the United Kingdom. For any question, request or complaint, email {mail}.</p>
    <h3>Not medical advice</h3>
    <p>Eigengrau is an artistic experience, not a medical service. If sleep problems are affecting your life, speak to your GP or visit the NHS pages linked in each mode. In an emergency call 999, or 111 for urgent advice.</p>
    <h3>Light and sound</h3>
    <p>Some modes use flashing light, sudden sounds and screen shake. Flashing is kept at or below 3 flashes per second, but if you have photosensitive epilepsy or feel unwell, stop using the site. Wake up or Esc stops a mode at once.</p>
    <h3>Privacy</h3>
    <p>This site follows UK GDPR and the Data Protection Act 2018. It collects:</p>
    <ul>
      <li><b>Google Analytics</b> (ID G-WBPD43XXSK): pages and modes viewed, how long, approximate location, device and browser, using Google Analytics cookies (such as _ga). Google provides this service for us. It is used to understand how the site is used (legitimate interests). Data is kept for up to 14 months. You can opt out with Google's opt-out browser add-on or by blocking cookies.</li>
      <li><b>Google sign-in</b> (optional, only to unlock memory): your name, email address and profile picture, and a sign-in session cookie (session_token) that keeps you logged in.</li>
      <li><b>Donations</b> (optional): payments are handled by Stripe. This site never sees or stores your card details; it keeps only a record that your donation was paid.</li>
      <li><b>Settings in your browser</b>: choices like sun sync, moon sync, your timezone or location for sunrise, sleep length and cycle modes are saved only in your own browser (local storage) and are not sent to us.</li>
      <li><b>Visitor count</b>: the "sleepless souls here now" number is anonymous.</li>
    </ul>
    <p>No advertising cookies are used and your data is never sold. You can ask to see, correct or delete your data, or object to its use, by emailing {mail}. If you are unhappy with how your data is handled, you can complain to the Information Commissioner's Office at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.</p>
    <h3>Content</h3>
    <p>The visuals and music are made for this site, apart from a few free (CC0) sound recordings. Links to other sites, such as the NHS, are provided for information; we are not responsible for their content.</p>
    <p className="legal-updated">Last updated November 2026.</p>
  </>
);

export const LegalLink = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // a count of open panels, so Esc closes only the top one (Round 198)
    window.__modals = (window.__modals || 0) + 1;
    // Esc closes this panel instead of waking up
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); setOpen(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__modals -= 1; }, 0); };
  }, [open]);
  return (
    <>
      <button type="button" className="legal-link" onClick={() => setOpen(true)} data-testid="legal-link">legal &amp; privacy</button>
      {open && createPortal(
        <div className="legal-backdrop" onClick={() => setOpen(false)} data-testid="legal-backdrop">
          <section className="legal-panel" role="dialog" aria-modal="true" aria-label="Legal and privacy" onClick={(e) => e.stopPropagation()} data-testid="legal-panel">
            <button type="button" className="legal-close" onClick={() => setOpen(false)} aria-label="Close" data-testid="legal-close-button"><X size={16} /></button>
            <h2>legal &amp; privacy</h2>
            <Sections />
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};
