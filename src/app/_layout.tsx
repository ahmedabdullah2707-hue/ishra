import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic";
import { Alexandria_600SemiBold, Alexandria_700Bold } from "@expo-google-fonts/alexandria";
import { useFonts } from "expo-font";
import { DefaultTheme, Stack, ThemeProvider as NavTheme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { I18nManager, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "@/theme/motion-once";
import { CardFlight } from "@/components/CardFlight";
import { LaunchCover } from "@/components/aumi/LaunchCover";
import { OverlayHost } from "@/components/Overlay";
import { ToastProvider } from "@/components/ui";
import { flight } from "@/lib/flight";
import { ThemeProvider, useTheme } from "@/theme/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});
// left/right تنقلب بالعربي بالجهازين. الآيفون يرجّع هالإعداد كل فتحة وأندرويد يحفظه للفتحة الجاية،
// فإذا طفيناه يصير الشكل يختلف بين أول فتحة والثانية. نثبته على الوضع الأصلي.
// القاعدة: بأي مكان اتجاهه عربي نكتب start/end (start = يمين)،
// و left/right الفعلية بس داخل حاوية direction: "ltr" (الشريط السفلي، الرسومات، السحّابات).
if (Platform.OS !== "web") I18nManager.swapLeftAndRightInRTL(true);
if (Platform.OS !== "web" && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

function Root() {
  const { c, mode } = useTheme();
  // خلفية التنقل بلون الصفحة، حتى ما تومض رمادي بين شاشتين (خصوصاً بالليل)
  const nav = useMemo(() => ({ ...DefaultTheme, dark: mode === "dark", colors: { ...DefaultTheme.colors, background: c.cream } }), [c, mode]);
  return (
    <View style={{ flex: 1, backgroundColor: c.cream }} {...(Platform.OS === "web" ? { dir: "rtl" } : {})}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <ToastProvider>
        <NavTheme value={nav}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.cream }, animation: "slide_from_left" }}>
            {/* لما البطاقة تطير من المحفظة، هي الحركة، والصفحة ما تنسحب وياها */}
            <Stack.Screen name="card/[id]" options={() => ({ animation: flight.get() ? "none" : "slide_from_left" })} />
          </Stack>
          <CardFlight />
          <OverlayHost />
        </NavTheme>
      </ToastProvider>
      <LaunchCover />
    </View>
  );
}

export default function Layout() {
  const [loaded] = useFonts({
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
    Alexandria_600SemiBold, Alexandria_700Bold,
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
