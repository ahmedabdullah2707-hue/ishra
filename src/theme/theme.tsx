import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import { palettes, type Colors, type Mode } from "./tokens";

export type ThemePref = "light" | "dark" | "system";
type Ctx = { mode: Mode; pref: ThemePref; c: Colors; setPref: (p: ThemePref) => void };

const ThemeCtx = createContext<Ctx>({ mode: "light", pref: "system", c: palettes.light, setPref: () => {} });
const KEY = "lp_theme";

async function load(): Promise<ThemePref | null> {
  try {
    const v = Platform.OS === "web" ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    // نفس ترحيل الموقع: الأسماء القديمة (glass/olive) تصير ليلي
    if (v === "glass" || v === "olive") return "dark";
    return v === "light" || v === "dark" || v === "system" ? v : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>("system");
  useEffect(() => { load().then((p) => p && setPrefState(p)); }, []);
  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    if (Platform.OS === "web") globalThis.localStorage?.setItem(KEY, p);
    else SecureStore.setItemAsync(KEY, p).catch(() => {});
  }, []);
  const mode: Mode = pref === "system" ? (sys === "dark" ? "dark" : "light") : pref;
  const value = useMemo(() => ({ mode, pref, c: palettes[mode], setPref }), [mode, pref, setPref]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
