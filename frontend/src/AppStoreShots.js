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

const VIDEOS = [["app-preview", "iphone", "iPhone", "886 × 1920", 20], ["app-preview", "ipad", "iPad", "1200 × 1600", 20], ["trailer", "square", "Socials trailer, square", "1080 × 1080", 15]];

const Preview = ({ kind, dev, label, size, secs }) => {
  const file = `eigengrau-${kind}-${dev}.mp4`;
  return (
    <figure className="ass-shot" data-testid={`video-${dev}`}>
      <video src={`${BASE}/${file}`} controls playsInline preload="metadata" data-testid={`video-preview-${dev}`} />
      <figcaption>
        <span>Insomnia to Dawn Chorus<small>{label} · {size} · {secs} s H.264 MP4, 30 fps, with sound</small></span>
        <a className="ass-btn" href={`${BASE}/${file}`} download={file} target="_blank" rel="noopener" data-testid={`video-download-${dev}`}><Download size={14} /> download</a>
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
      <section data-testid="section-app-previews">
        <h2>App preview videos and socials trailer</h2>
        <div className="ass-grid">
          {VIDEOS.map(([kind, dev, label, size, secs]) => <Preview key={dev} kind={kind} dev={dev} label={label} size={size} secs={secs} />)}
        </div>
      </section>
    </main>
  );
}
