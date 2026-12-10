import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic";
import { NotoNaskhArabic_600SemiBold, NotoNaskhArabic_700Bold } from "@expo-google-fonts/noto-naskh-arabic";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { I18nManager, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "@/components/ui";
import { ThemeProvider, useTheme } from "@/theme/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});
// نحاول نخلي left/right اتجاهات فعلية مثل الويب، بس بالمعمارية الجديدة (Fabric) هالإعداد ما يمشي دائماً
// والآيفون يقلب left/right. لهذا: بأي مكان اتجاهه عربي نكتب start/end (start = يمين)،
// و left/right الفعلية بس داخل حاوية direction: "ltr" (الشريط السفلي، الرسومات، السحّابات).
if (Platform.OS !== "web") I18nManager.swapLeftAndRightInRTL(false);
if (Platform.OS !== "web" && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

function Root() {
  const { c, mode } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.cream }} {...(Platform.OS === "web" ? { dir: "rtl" } : {})}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <ToastProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" }, animation: "slide_from_left" }} />
      </ToastProvider>
    </View>
  );
}

export default function Layout() {
  const [loaded] = useFonts({
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
    NotoNaskhArabic_600SemiBold, NotoNaskhArabic_700Bold,
  });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Root />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
