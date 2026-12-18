import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const EMAIL = "noisyboiler@googlemail.com";
const mail = <a href={`mailto:${EMAIL}`} data-testid="legal-email-link">{EMAIL}</a>;

// Round 187: legal information (UK), opened from the footer
const Sections = () => (
  <>
    <h3>Who runs this site</h3>
    <p>Eigengrau (eigengrau.life) is a voluntary sleep health portal, run as a personal, non-commercial project from the United Kingdom. It is free to use: it takes no donations or payments and carries no advertising. For any question, request or complaint, email {mail}.</p>
    <h3>Not medical advice</h3>
    <p>Eigengrau is an artistic experience, not a medical service. If sleep problems are affecting your life, speak to your GP or visit the NHS pages linked in each mode. In an emergency call 999, or 111 for urgent advice.</p>
    <h3>Light and sound</h3>
    <p>Some modes use flashing light, sudden sounds and screen shake. Flashing is kept at or below 3 flashes per second, but if you have photosensitive epilepsy or feel unwell, stop using the site. Esc stops a mode at once, and pause effects and noise silences all sound.</p>
    <h3>Privacy</h3>
    <p>This site follows UK GDPR and the Data Protection Act 2018. It collects:</p>
    <ul>
      <li><b>Google Analytics</b> (ID G-WBPD43XXSK): pages and modes viewed, how long, approximate location, device and browser, using Google Analytics cookies (such as _ga). Google provides this service for us. It is used to understand how the site is used (legitimate interests). Data is kept for up to 14 months. You can opt out with Google's opt-out browser add-on or by blocking cookies.</li>
      <li><b>Settings in your browser</b>: choices like your sleep countdown length, alarm time, cycle pace and the location used to place the sun and moon (only if you allow it; otherwise your timezone is used) are saved only in your own browser (local storage) and are not sent to us; the story book volume and Distraction mix are kept only for the visit (session storage).</li>
      <li><b>Fonts</b>: the site's fonts come from Google Fonts, so your browser's address reaches Google when they load.</li>
    </ul>
    <p>There are no accounts or sign-in, no payments, no advertising and no advertising cookies, and your data is never sold. You can ask to see, correct or delete your data, or object to its use, by emailing {mail}. If you are unhappy with how your data is handled, you can complain to the Information Commissioner's Office at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.</p>
    <h3>Content</h3>
    <p>The visuals and music are made for this site, apart from a few free (CC0) sound recordings. Links to other sites, such as the NHS and the charities shown under the about text, are provided for information; we are not responsible for their content.</p>
    <p className="legal-updated">Last updated December 2026.</p>
    <p className="legal-pages">The full policy, covering the iPhone and Android app too, and help: <a href="/privacy.html" target="_blank" rel="noopener" data-testid="legal-privacy-page-link">privacy policy</a> · <a href="/support.html" target="_blank" rel="noopener" data-testid="legal-support-page-link">support</a></p>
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
      <button type="button" className="legal-link" onClick={() => setOpen(true)} aria-label="notices: privacy, data and legal information" data-testid="legal-link">notices</button>
      {open && createPortal(
        <div className="legal-backdrop" onClick={() => setOpen(false)} data-testid="legal-backdrop">
          <section className="legal-panel" role="dialog" aria-modal="true" aria-label="Notices" onClick={(e) => e.stopPropagation()} data-testid="legal-panel">
            <button type="button" className="legal-close" onClick={() => setOpen(false)} aria-label="Close" data-testid="legal-close-button"><X size={16} /></button>
            <h2>notices</h2>
            <Sections />
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};
