import { useState } from "react";
import { TrainFront } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { setTrainVolume, setTrainSpeed, trainLevel, TRAIN_SPEEDS } from "@/trainTrack";

const TrainSpeed = () => {
  const [speed, setSpeed] = useState(trainLevel.speed);
  return (
    <div className="train-speed" role="group" aria-label="Train speed" data-testid="train-speed">
      {Object.keys(TRAIN_SPEEDS).map((k) => (
        <button key={k} type="button" className="ts-opt" aria-pressed={speed === k}
          onClick={() => { setSpeed(k); setTrainSpeed(k); }} data-testid={`train-speed-${k}`}>{k}</button>
      ))}
    </div>
  );
};

export const TrainVolume = () => {
  const [v, setV] = useState(Math.round(trainLevel.v * 100));
  return (
    <>
      <div className="train-volume" data-testid="train-volume">
        <TrainFront size={14} aria-hidden="true" />
        <span className="tv-label">train</span>
        <Slider className="tv-slider" min={0} max={150} step={5} value={[v]} aria-label="Train volume"
          onValueChange={([x]) => { setV(x); setTrainVolume(x / 100); }} data-testid="train-volume-slider" />
        <span className="tv-value" data-testid="train-volume-value">{v}%</span>
      </div>
      <TrainSpeed />
    </>
  );
};
