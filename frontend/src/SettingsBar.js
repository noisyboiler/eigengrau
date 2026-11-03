import { Fish, Moon, Volume2, VolumeX, Wind, BedDouble } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { formatTime } from "@/useSleepTimer";

export const SettingsBar = ({ speed, onSpeed, sound, onSound, fishMode, onFishMode, sleepMin, onSleep, remaining, asleep, breathing, onBreathing, onBedtime }) => (
  <div className="settings" data-testid="settings-bar">
    <label className="speed">
      <span className="speed-label">Speed</span>
      <Slider className="speed-slider" min={0.1} max={2.5} step={0.05} value={[speed]} onValueChange={([v]) => onSpeed(v)} data-testid="speed-slider" />
      <span className="speed-value" data-testid="speed-value">{speed.toFixed(2)}×</span>
    </label>
    <button className="chip" onClick={onFishMode} data-testid="fish-mode-toggle">
      <Fish size={14} /> {fishMode > 0 ? "Follow" : "Flee"}
    </button>
    <button className="chip" onClick={onSound} data-active={sound} data-testid="sound-toggle" aria-label="Toggle ambient hum">
      {sound ? <Volume2 size={14} /> : <VolumeX size={14} />} Hum
    </button>
    <button className="chip" onClick={onSleep} data-active={sleepMin > 0} data-testid="sleep-timer-button">
      <Moon size={14} /> {asleep ? "Wake" : sleepMin ? formatTime(remaining) : "Sleep"}
    </button>
    <button className="chip" onClick={onBreathing} data-active={breathing} data-testid="breathing-toggle">
      <Wind size={14} /> Breathe
    </button>
    <button className="chip chip-bedtime" onClick={onBedtime} data-testid="bedtime-button">
      <BedDouble size={14} /> Bedtime
    </button>
  </div>
);
