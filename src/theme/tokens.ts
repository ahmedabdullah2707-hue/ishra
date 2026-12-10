/**
 * نظام التصميم: نسخة طبق الأصل من متغيرات globals.css بالموقع.
 * أي لون يتغير هناك لازم يتغير هنا بنفس القيمة.
 */
export type Mode = "light" | "dark";

const light = {
  forest950: "#0c2328", forest900: "#123039", forest800: "#163a44", forest700: "#1f4c57", forest500: "#3f8592", forest100: "#dceef0", forest50: "#edf6f7",
  cream: "#f4f2ee", cream2: "#ebe7e0", paper: "#fffefc", line: "#e6e0d6", lineSoft: "rgba(40, 60, 66, 0.08)",
  ink: "#1a1d1f", ink2: "#5c6367", ink3: "#959a9c",
  gold: "#c9952e", gold2: "#e6b04a", goldSoft: "#f8ecd2",
  coral: "#f29a7c", coral2: "#ec8565", onCoral: "#3a160a", coralSoft: "#fde8e0",
  sky: "#4f8fe6", skyBg: "rgba(79, 143, 230, 0.13)",
  mint: "#2e9a6e", mintBg: "rgba(46, 154, 110, 0.13)",
  rose: "#d0647d", roseBg: "rgba(208, 100, 125, 0.13)",
  amber: "#c9952e", amberBg: "rgba(230, 176, 74, 0.16)",
  chart: "#2e9a6e",
  brandText: "#163a44", brandTint: "#e6f2f3",
  hero: "linear-gradient(150deg, #1f4a55 0%, #153842 55%, #0f2b33 100%)",
  dockBg: "#0f2b33", dockStroke: "rgba(255, 255, 255, 0.05)",
  press: "rgba(26, 29, 31, 0.05)",
  glow1: "rgba(242, 154, 124, 0.12)", glow2: "rgba(31, 76, 87, 0.1)",
  skelA: "#ebe7e0", skelB: "#f6f4f0",
  danger: "#b4321f", dangerBg: "#fbe9e5", ok: "#2e8a6a", okBg: "#ddf3ea", warn: "#7a4b00", warnBg: "#fbf0d9",
  shadowSm: "0px 1px 2px rgba(40, 30, 10, 0.05)",
  shadow: "0px 1px 2px rgba(40, 30, 10, 0.04), 0px 12px 32px -14px rgba(40, 30, 10, 0.2)",
  shadowLg: "0px 24px 60px -20px rgba(12, 35, 40, 0.5)",
  stampOn: "#ffffff",
};

const dark: typeof light = {
  forest950: "#0a181c", forest900: "#10232a", forest800: "#24505b", forest700: "#6fb8c4", forest500: "#86c6d0", forest100: "#173039", forest50: "#142a31",
  cream: "#0f1f24", cream2: "#1b3139", paper: "#16292f", line: "#24404a", lineSoft: "rgba(255, 255, 255, 0.06)",
  ink: "#e9eff0", ink2: "#a6b5b8", ink3: "#74878b",
  gold: "#e6b04a", gold2: "#efc26a", goldSoft: "rgba(230, 176, 74, 0.14)",
  coral: "#f29a7c", coral2: "#f4a98d", onCoral: "#3a160a", coralSoft: "rgba(242, 154, 124, 0.14)",
  sky: "#8dbaf7", skyBg: "rgba(141, 186, 247, 0.14)",
  mint: "#7fd8b0", mintBg: "rgba(127, 216, 176, 0.14)",
  rose: "#f2a4b5", roseBg: "rgba(242, 164, 181, 0.14)",
  amber: "#efc26a", amberBg: "rgba(239, 194, 106, 0.14)",
  chart: "#7fd8b0",
  brandText: "#8fd0da", brandTint: "rgba(111, 184, 196, 0.14)",
  hero: "linear-gradient(150deg, #22444d 0%, #1a363e 55%, #142c33 100%)",
  dockBg: "#0b181c", dockStroke: "rgba(255, 255, 255, 0.07)",
  press: "rgba(255, 255, 255, 0.05)",
  glow1: "rgba(242, 154, 124, 0.06)", glow2: "rgba(111, 184, 196, 0.07)",
  skelA: "#172b31", skelB: "#1e363d",
  danger: "#f4a08f", dangerBg: "rgba(244, 160, 143, 0.14)", ok: "#7fd8b0", okBg: "rgba(127, 216, 176, 0.14)", warn: "#efc26a", warnBg: "rgba(239, 194, 106, 0.14)",
  shadowSm: "0px 0px 0px 1px rgba(255, 255, 255, 0.05)",
  shadow: "0px 0px 0px 1px rgba(255, 255, 255, 0.05), 0px 14px 30px -18px rgba(0, 0, 0, 0.7)",
  shadowLg: "0px 0px 0px 1px rgba(255, 255, 255, 0.06), 0px 26px 50px -20px rgba(0, 0, 0, 0.75)",
  stampOn: "#ece9e2",
};

export const palettes = { light, dark };
export type Colors = typeof light;

export const radius = { sm: 12, md: 20, lg: 28, pill: 999 };

/** الخطوط نفسها: IBM Plex Sans Arabic للنص و Noto Naskh Arabic للعناوين */
export const font = {
  regular: "IBMPlexSansArabic_400Regular",
  medium: "IBMPlexSansArabic_500Medium",
  semibold: "IBMPlexSansArabic_600SemiBold",
  bold: "IBMPlexSansArabic_700Bold",
  display: "NotoNaskhArabic_700Bold",
  displaySemi: "NotoNaskhArabic_600SemiBold",
};

/** وزن الخط → اسم الملف (React Native ما يركّب الوزن على خط مخصص) */
export const weight = (w: 400 | 500 | 600 | 700 | 800 = 400) =>
  w >= 700 ? font.bold : w === 600 ? font.semibold : w === 500 ? font.medium : font.regular;

/** عرض المحتوى مثل .shell بالموقع */
export const SHELL_PAD = 18;
export const NAV_H = 76;
