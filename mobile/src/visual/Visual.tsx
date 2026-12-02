// The website's own canvas modes, running in a WebView behind the native controls.
import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView as RNWebView } from "react-native-webview";

const WebView: any = RNWebView;
import { visualHtml } from "./visualHtml";
import { SITE } from "@/src/api";

export type VisualHandle = { send: (m: Record<string, unknown>) => void };
type Props = { onMessage?: (m: any) => void };

export const Visual = forwardRef<VisualHandle, Props>(({ onMessage }, ref) => {
  const web = useRef<any>(null);
  const queue = useRef<string[]>([]);
  const ready = useRef(false);
  const html = useMemo(() => visualHtml(SITE), []);
  useImperativeHandle(ref, () => ({
    send: (m) => {
      const js = `window.eg && window.eg(${JSON.stringify(m)}); true;`;
      if (ready.current) web.current?.injectJavaScript(js);
      else queue.current.push(js);
    },
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" testID="canvas-experience">
      <WebView
        ref={web}
        source={{ html, baseUrl: `${SITE}/` }}
        originWhitelist={["*"]}
        style={styles.web}
        scrollEnabled={false}
        bounces={false}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction
        allowsInlineMediaPlayback={false}
        onMessage={(e: any) => {
          let m: any;
          try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
          if (m.t === "ready") {
            ready.current = true;
            queue.current.forEach((js) => web.current?.injectJavaScript(js));
            queue.current = [];
          }
          onMessage?.(m);
        }}
      />
    </View>
  );
});
Visual.displayName = "Visual";

const styles = StyleSheet.create({ web: { flex: 1, backgroundColor: "#120f2a" } });
