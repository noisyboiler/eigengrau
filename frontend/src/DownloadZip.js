import { useEffect } from "react";
import { Download } from "lucide-react";

// in a sandboxed preview frame Chrome silently blocks downloads, so offer the page in its own tab
export const FramedNote = () => {
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  if (!framed) return null;
  return (
    <p className="dl-framed" data-testid="framed-note">
      This page is open inside a preview frame, which can block downloads.{" "}
      <a href={window.location.href} target="_blank" rel="noopener" data-testid="open-in-new-tab-link">Open it in its own tab</a> and click again.
    </p>
  );
};

export default function DownloadZip() {
  useEffect(() => {
    document.querySelectorAll('meta[name="robots"]').forEach((m) => m.remove());
    document.head.appendChild(Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" }));
    document.title = "eigengrau · download";
  }, []);
  return (
    <main className="ass-page dl-page" data-testid="download-eigengrau-page">
      <h1>eigengrau · app code</h1>
      <p>The website, the server and the iPhone app in one ZIP. It contains no .env files, keys or passwords. README.txt inside lists the settings you need to fill in.</p>
      <a className="ass-btn dl-btn" href="/eigengrau.zip" target="_blank" rel="noopener" data-testid="download-eigengrau-button">
        <Download size={18} /> download eigengrau.zip
      </a>
      <FramedNote />
    </main>
  );
}
