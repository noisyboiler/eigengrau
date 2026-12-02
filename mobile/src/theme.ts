// Design tokens: Eigengrau's own night palette, mirrored from the website (App.css "sh" palette).
// The app has one fixed dark look, like the site, so only one scheme is defined.
import { useMemo } from "react";
import { StyleSheet } from "react-native";

const palette = {
  surface: "#120f2a", // sh-ink: the night behind everything
  onSurface: "#f4efff", // sh-pearl
  surfaceSecondary: "rgba(14,12,30,0.96)", // panels (legal, notes, drip, guide)
  onSurfaceSecondary: "rgba(229,231,235,0.85)",
  surfaceTertiary: "rgba(28,22,64,0.55)", // chips
  onSurfaceTertiary: "#a9a3c9", // sh-mist
  surfaceInverse: "#ffe7a3",
  onSurfaceInverse: "#120f2a",
  muted: "rgba(244,239,255,0.5)",

  brand: "#ffe7a3", // sh-gold
  onBrand: "#120f2a",
  brandPrimary: "#ffe7a3",
  onBrandPrimary: "#120f2a",
  brandSecondary: "#c9b8ff", // sh-lav
  onBrandSecondary: "#120f2a",
  brandTertiary: "rgba(201,184,255,0.1)",
  onBrandTertiary: "#a9a3c9",

  success: "#a3e635",
  onSuccess: "#0a0a0a",
  warning: "#fde68a",
  onWarning: "#120f2a",
  error: "#fca5a5",
  onError: "#120f2a",
  info: "#c9b8ff",
  onInfo: "#120f2a",

  border: "rgba(201,184,255,0.28)",
  borderStrong: "rgba(201,184,255,0.5)",
  divider: "rgba(201,184,255,0.18)",

  // Eigengrau specials
  black: "#000000",
  deep: "#050508",
  pearl: "#f4efff",
  lav: "#c9b8ff",
  mist: "#a9a3c9",
  gold: "#ffe7a3",
  amber: "#fde68a",
  sleepOrange: "#c2510f",
  sleepOrangeActive: "#9a3a05",
  wakeTimer: "rgba(232,170,120,0.75)",
  wakeTimerBold: "#e8894a",
  pillBg: "rgba(40,10,14,0.55)",
  pillBorder: "rgba(255,120,120,0.35)",
  pillText: "rgba(255,214,214,0.85)",
  listBg: "rgba(18,15,42,0.55)",
  brightBg: "rgba(22,15,10,0.62)",
  backdrop: "rgba(3,3,8,0.72)",
  inputBg: "rgba(30,16,10,0.7)",
  inputBorder: "rgba(255,214,170,0.35)",
  inputText: "#fff3e4",
  note: "rgba(210,200,230,1)",
  madeIt: "rgba(255,236,210,0.92)",
  goodnight: "rgba(255,231,163,0.75)",
  dawnNote: "rgba(253,230,138,0.55)",
  link: "rgba(229,231,235,0.6)",
  faint: "rgba(229,231,235,0.5)",
  mark: "rgba(235,225,255,0.55)",
  moonVeil: "#000004",
};

export type ThemeColors = typeof palette;
export const colors = palette;

export const fonts = {
  serif: "CormorantGaramond_300Light_Italic",
  serifRegular: "CormorantGaramond_400Regular",
  serifItalic: "CormorantGaramond_400Regular_Italic",
  sans: "Mulish_400Regular",
  sansBold: "Mulish_600SemiBold",
  sansHeavy: "Mulish_700Bold",
};

export function useTheme(): { scheme: "dark"; colors: ThemeColors } {
  return { scheme: "dark", colors: palette };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    return useMemo(() => StyleSheet.create(factory(palette)), []);
  };
}
