import { Moon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const SleepStory = () => (
  <Dialog>
    <DialogTrigger asChild>
      <button className="story-link" data-testid="sleep-story-button"><Moon size={12} /> <span className="story-long">Why I built Zepto World</span><span className="story-short">My story</span></button>
    </DialogTrigger>
    <DialogContent className="story-dialog" data-testid="sleep-story-dialog">
      <span className="story-kicker">A note from the maker</span>
      <DialogTitle className="story-title">Why I built Zepto World</DialogTitle>
      <DialogDescription asChild>
        <div className="story-body" data-testid="sleep-story-text">
          <p>I can't sleep, so I want to help others sleep.</p>
          <p>I made Zepto World to help people fall asleep. If you're lying awake too, close your eyes for a while and let the fish keep you company.</p>
        </div>
      </DialogDescription>
    </DialogContent>
  </Dialog>
);
