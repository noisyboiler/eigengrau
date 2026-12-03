import { type ReactNode, useState } from "react";
import { View } from "react-native";

// Round 232: options shown from the mode links use text at 78% of their normal size
export const TINGLE = 0.78;

// like CSS zoom: lays the children out wider, then shrinks them to fit `width` with no gap left below
export const Zoom = ({ k, width, children }: { k: number; width: number; children: ReactNode }) => {
  const [h, setH] = useState(0);
  if (k === 1) return <>{children}</>;
  const inner = width / k;
  return (
    <View style={{ width, height: h ? h * k : undefined }}>
      <View onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={{ width: inner, transform: [{ translateX: -(inner - width) / 2 }, { translateY: -(h - h * k) / 2 }, { scale: k }] }}>
        {children}
      </View>
    </View>
  );
};
