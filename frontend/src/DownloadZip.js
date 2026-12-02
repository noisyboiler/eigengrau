import { useEffect } from "react";
import { Download } from "lucide-react";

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
      <a className="ass-btn dl-btn" href={`${process.env.PUBLIC_URL}/eigengrau.zip`} download="eigengrau.zip" data-testid="download-eigengrau-button">
        <Download size={18} /> download eigengrau.zip
      </a>
    </main>
  );
}
