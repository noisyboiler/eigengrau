import { type ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

// iPad: the phone layout drawn a little larger, so nothing looks tiny on a big screen.
// Phones (shortest side under 600 pt) stay exactly at 1.
export const useUiScale = () => {
  const { width, height } = useWindowDimensions();
  // landscape scales by height so the modes list still fits top to bottom
  const s = Math.min(1.4, Math.max(1, width > height ? height / 700 : Math.min(width, height) / 600));
  const w = width / s, h = height / s;
  return { s, width, height, w, h, wide: w >= 760 };
};

// a layer laid out in "phone points" (w × h) and scaled up to fill the screen
export const Scaled = ({ children, pointerEvents = "box-none", testID }: { children: ReactNode; pointerEvents?: "box-none" | "none" | "auto"; testID?: string }) => {
  const { s, width, height, w, h } = useUiScale();
  if (s === 1) return <View style={StyleSheet.absoluteFill} pointerEvents={pointerEvents} testID={testID}>{children}</View>;
  return (
    <View pointerEvents={pointerEvents} testID={testID}
      style={{ position: "absolute", width: w, height: h, left: (width - w) / 2, top: (height - h) / 2, transform: [{ scale: s }] }}>
      {children}
    </View>
  );
};
