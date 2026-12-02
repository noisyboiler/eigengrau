import { useEffect } from "react";
import { Download } from "lucide-react";
import { FramedNote } from "@/DownloadZip";

const BASE = `${process.env.PUBLIC_URL}/app-store-screenshots`;
const MODES = [["dawn-chorus", "Dawn Chorus"], ["eyelid-hallucinations", "Eyelid Hallucinations"], ["dreaming", "Dreaming"], ["you-made-it", "You Made It"]];
const DEVICES = [["iphone-6.9", 'iPhone 6.9"', "1320 × 2868"], ["ipad-13", 'iPad 13"', "2064 × 2752"]];

const Shot = ({ mode, name, dev, label, size }) => {
  const file = `eigengrau-${mode}-${dev}.png`;
  return (
    <figure className="ass-shot" data-testid={`shot-${mode}-${dev}`}>
      <a href={`${BASE}/${file}`} target="_blank" rel="noopener noreferrer" data-testid={`shot-preview-${mode}-${dev}`}>
        <img src={`${BASE}/${file}`} alt={`${name}, ${label}`} loading="lazy" />
      </a>
      <figcaption>
        <span>{name}<small>{label} · {size} PNG</small></span>
        <a className="ass-btn" href={`${BASE}/${file}`} download={file} target="_blank" rel="noopener" data-testid={`shot-download-${mode}-${dev}`}><Download size={14} /> download</a>
      </figcaption>
    </figure>
  );
};

export default function AppStoreShots() {
  useEffect(() => {
    document.querySelectorAll('meta[name="robots"]').forEach((m) => m.remove());
    document.head.appendChild(Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" }));
    document.title = "eigengrau · App Store screenshots";
  }, []);
  return (
    <main className="ass-page" data-testid="app-store-screenshots-page">
      <header>
        <h1>eigengrau · App Store screenshots</h1>
        <a className="ass-btn" href="/app-store-screenshots/eigengrau-app-store-screenshots.zip" target="_blank" rel="noopener" data-testid="download-all-button"><Download size={14} /> download all (zip)</a>
      </header>
      <FramedNote />
      {DEVICES.map(([dev, label, size]) => (
        <section key={dev} data-testid={`section-${dev}`}>
          <h2>{label} portrait · {size}</h2>
          <div className="ass-grid">
            {MODES.map(([mode, name]) => <Shot key={mode} mode={mode} name={name} dev={dev} label={label} size={size} />)}
          </div>
        </section>
      ))}
    </main>
  );
}
