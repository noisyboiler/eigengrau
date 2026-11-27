import { useState } from "react";

const artist = (id, name) => ({ uri: `spotify:artist:${id}`, name });

export const MODE_MUSIC = {
  eigengrau: artist("36pCa1JHc6hlGbfEmLzJQc", "Stars Of The Lid"),
  phosphenes: artist("5oOhM2DFWab8XhSdQiITry", "Tycho"),
  afterglow: artist("7yxi31szvlbwvKq9dYOmFI", "Jon Hopkins"),
  dream: artist("5Wabl1lPdNOeIn0SQ5A1mp", "Cocteau Twins"),
  afx: artist("6kBDZFXuLrZgHnvmPu9NsG", "Aphex Twin"),
  milkyway: artist("7MSUfLeTdDEoZiJPDSBXgi", "Brian Eno"),
  mayday: artist("0v6N0xV7AfHHKVcgUOjC51", "Derrick May"),
};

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
