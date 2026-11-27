import { useState } from "react";

const album = (id, name) => ({ uri: `spotify:album:${id}`, name });
const artist = (id, name) => ({ uri: `spotify:artist:${id}`, name });

export const APOLLO = album("1Km58i317Pm5bQR3wPHKcO", "Brian Eno: Apollo");
export const STARS_OF_THE_LID = artist("36pCa1JHc6hlGbfEmLzJQc", "Stars Of The Lid");
export const pickDefaultMusic = () => (Math.random() < 0.5 ? APOLLO : STARS_OF_THE_LID);

const KEY = "closed-eyes-mode-music";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export const useModeMusic = () => {
  const [mine, setMine] = useState(load);
  const pin = (modeId, uri) => setMine((m) => {
    const nextMap = { ...m };
    if (uri) nextMap[modeId] = uri; else delete nextMap[modeId];
    localStorage.setItem(KEY, JSON.stringify(nextMap));
    return nextMap;
  });
  return { mine, pin };
};
