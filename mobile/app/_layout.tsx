import { Stack } from "expo-router";
import { LogBox, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Mulish_400Regular, Mulish_600SemiBold, Mulish_700Bold } from "@expo-google-fonts/mulish";
import { CormorantGaramond_300Light_Italic, CormorantGaramond_400Regular, CormorantGaramond_400Regular_Italic } from "@expo-google-fonts/cormorant-garamond";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { colors } from "@/src/theme";

LogBox.ignoreAllLogs(true);

export default function RootLayout() {
  const [loaded, error] = useFonts({ Mulish_400Regular, Mulish_600SemiBold, Mulish_700Bold, CormorantGaramond_300Light_Italic, CormorantGaramond_400Regular, CormorantGaramond_400Regular_Italic });
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <StatusBar style="light" />
          {loaded || error ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} /> : <View style={styles.root} />}
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface } });
