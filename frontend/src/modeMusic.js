import { useState } from "react";
import { BOARDS_OF_CANADA_URI } from "@/config";

const artist = (id, name) => ({ uri: `spotify:artist:${id}`, name });

export const MODE_MUSIC = {
  eigengrau: artist("36pCa1JHc6hlGbfEmLzJQc", "Stars Of The Lid"),
  phosphenes: artist("5oOhM2DFWab8XhSdQiITry", "Tycho"),
  kaleidoscope: artist("7Eu1txygG6nJttLHbZdQOh", "Four Tet"),
  afterglow: artist("7yxi31szvlbwvKq9dYOmFI", "Jon Hopkins"),
  dream: artist("5Wabl1lPdNOeIn0SQ5A1mp", "Cocteau Twins"),
  microdot: artist("6WH1V41LwGDGmlPUhSZLHO", "Autechre"),
  snake: artist("0dmPX6ovclgOy8WWJaFEUU", "Kraftwerk"),
  worm: artist("0uCCBpmg6MrPb1KY2msceF", "Burial"),
  afx: artist("6kBDZFXuLrZgHnvmPu9NsG", "Aphex Twin"),
  tron: artist("4tZwfgrHOc3mvqYlEYSvVi", "Daft Punk"),
  circuit: { uri: BOARDS_OF_CANADA_URI, name: "Boards of Canada" },
  milkyway: artist("7MSUfLeTdDEoZiJPDSBXgi", "Brian Eno"),
  starwars: artist("4P70aqttdpJ9vuYFDmf7f6", "Vangelis"),
  darko: artist("4bthk9UfsYUYdcFyqxmSUU", "Tears For Fears"),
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
