import { useState } from "react";
import { TrainFront } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { setTrainVolume, trainLevel } from "@/trainTrack";

export const TrainVolume = () => {
  const [v, setV] = useState(Math.round(trainLevel.v * 100));
  return (
    <div className="train-volume" data-testid="train-volume">
      <TrainFront size={14} aria-hidden="true" />
      <span className="tv-label">train</span>
      <Slider className="tv-slider" min={0} max={150} step={5} value={[v]} aria-label="Train volume"
        onValueChange={([x]) => { setV(x); setTrainVolume(x / 100); }} data-testid="train-volume-slider" />
      <span className="tv-value" data-testid="train-volume-value">{v}%</span>
    </div>
  );
};
