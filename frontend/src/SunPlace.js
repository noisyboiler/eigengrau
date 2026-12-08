import { useEffect, useState } from "react";
import { HERE_TZ, askMyLocation, resetToTimezone, usingLocation } from "@/sunSync";

// Round 305: the sundial can stop using the exact location and go back to the timezone
export const SunPlace = () => {
  const [exact, setExact] = useState(usingLocation);
  useEffect(() => {
    const f = () => setExact(usingLocation());
    window.addEventListener("sun:place", f);
    return () => window.removeEventListener("sun:place", f);
  }, []);
  const city = HERE_TZ.split("/").pop().replace(/_/g, " ");
  return (
    <p className="sun-place" data-testid="sun-place">
      <span data-testid="sun-place-status">sundial: {exact ? "your location" : `your timezone (${city})`}</span>
      {exact
        ? <button type="button" onClick={resetToTimezone} title="stop using your exact location; place the sun and moon by your timezone"
            aria-label="reset to timezone: stop using your exact location and place the sun and moon by your timezone" data-testid="reset-timezone-button">reset to timezone</button>
        : <button type="button" onClick={askMyLocation} title="ask the browser for your location to place the sun and moon"
            aria-label="use my location: ask the browser for your location to place the sun and moon" data-testid="use-location-button">use my location</button>}
    </p>
  );
};
