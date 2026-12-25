/**
 * نظام التصميم: نسخة طبق الأصل من متغيرات globals.css بالموقع.
 * أي لون يتغير هناك لازم يتغير هنا بنفس القيمة.
 */
export type Mode = "light" | "dark";

/**
 * لوحة AUMI Card (2026-12-25): ألوان الشعار والافتتاحية، ويا العنابي من بطاقة المطعم بيها.
 * - بترولي (forest / hero / dock): الإطار والتنقل والروابط، لون المحفظة.
 * - مرجاني (coral): الزر الرئيسي والمختار، لون الطبّاگة.
 * - ذهبي (gold): الختم والجائزة والتقدم. عنابي (gift): كل شي يخص الهدايا.
 * - سماوي (sky1..skyNear): سماء الافتتاحية ورا رأس الصفحات.
 * coral2 = مرجاني غامق للنصوص، لأن المرجاني نفسه ما ينقري على الفاتح.
 */
const light = {
  forest950: "#143540", forest900: "#163a44", forest800: "#163a44", forest700: "#1f5663", forest500: "#3f8592", forest100: "#dcebed", forest50: "#edf5f5",
  cream: "#f6f2ea", cream2: "#ebe5d9", paper: "#fffdf9", line: "#e2dacb", lineSoft: "rgba(22, 58, 68, 0.09)",
  ink: "#17282e", ink2: "#51636a", ink3: "#56676c",
  gold: "#d39a31", gold2: "#e9b754", goldSoft: "#f9ecd0",
  coral: "#f29a7c", coral2: "#a13d2c", onCoral: "#3a160a", coralSoft: "#fce4da",
  sky: "#2f6796", skyBg: "rgba(47, 103, 150, 0.13)",
  mint: "#24705f", mintBg: "rgba(36, 112, 95, 0.13)",
  rose: "#96384a", roseBg: "rgba(150, 56, 74, 0.13)",
  amber: "#875a10", amberBg: "rgba(230, 176, 74, 0.24)",
  chart: "#3f8592",
  brandText: "#1f5663", brandTint: "#dfedef",
  hero: "radial-gradient(80% 100% at 100% 0%, rgba(111, 184, 196, 0.26), transparent 68%), linear-gradient(160deg, #20505d 0%, #163a44 55%, #113039 100%)",
  gift: "radial-gradient(90% 120% at 100% 0%, rgba(242, 154, 124, 0.24), transparent 62%), linear-gradient(155deg, #8d3d49 0%, #7a2f3b 50%, #61232e 100%)",
  sky1: "#cbe4e7", sky2: "#e4eeec", skyFar: "#bcdadd", skyNear: "#a9d0d5",
  dockBg: "#163a44", dockStroke: "rgba(255, 255, 255, 0.07)",
  press: "rgba(23, 40, 46, 0.05)",
  glow1: "rgba(203, 228, 231, 0.6)", glow2: "rgba(242, 154, 124, 0.1)",
  skelA: "#ebe5d9", skelB: "#f5f1e8",
  danger: "#b3281b", dangerBg: "#fbe4df", ok: "#1f6e5c", okBg: "#dcece4", warn: "#744b08", warnBg: "#faecca",
  shadowSm: "0px 1px 2px rgba(22, 58, 68, 0.07)",
  shadow: "0px 1px 2px rgba(22, 58, 68, 0.05), 0px 12px 32px -14px rgba(22, 58, 68, 0.24)",
  shadowLg: "0px 24px 60px -20px rgba(12, 35, 40, 0.5)",
  stampOn: "#ffffff",
};

const dark: typeof light = {
  forest950: "#143540", forest900: "#24505b", forest800: "#2c6673", forest700: "#7fc0cb", forest500: "#9bced7", forest100: "#1f4049", forest50: "#1a363e",
  cream: "#12292f", cream2: "#284952", paper: "#1b373f", line: "#355963", lineSoft: "rgba(233, 243, 244, 0.08)",
  ink: "#f1f5f3", ink2: "#bccbcd", ink3: "#a5b7ba",
  gold: "#e6b04a", gold2: "#efc26a", goldSoft: "rgba(230, 176, 74, 0.17)",
  coral: "#f29a7c", coral2: "#f7b8a1", onCoral: "#3a160a", coralSoft: "rgba(242, 154, 124, 0.17)",
  sky: "#9cc6ea", skyBg: "rgba(156, 198, 234, 0.15)",
  mint: "#8fd3bd", mintBg: "rgba(143, 211, 189, 0.15)",
  rose: "#f3a9b6", roseBg: "rgba(243, 169, 182, 0.15)",
  amber: "#efc26a", amberBg: "rgba(239, 194, 106, 0.16)",
  chart: "#7fc0cb",
  brandText: "#a0d6df", brandTint: "rgba(127, 192, 203, 0.17)",
  hero: "radial-gradient(80% 100% at 100% 0%, rgba(111, 184, 196, 0.22), transparent 68%), linear-gradient(160deg, #2a5d6a 0%, #214c58 55%, #1b404a 100%)",
  gift: "radial-gradient(90% 120% at 100% 0%, rgba(242, 154, 124, 0.24), transparent 62%), linear-gradient(155deg, #8d3d49 0%, #772e3a 50%, #5f222d 100%)",
  sky1: "#1d4550", sky2: "#173740", skyFar: "#22505c", skyNear: "#2a5d6a",
  dockBg: "#0c1f25", dockStroke: "rgba(233, 243, 244, 0.1)",
  press: "rgba(233, 243, 244, 0.06)",
  glow1: "rgba(111, 184, 196, 0.1)", glow2: "rgba(242, 154, 124, 0.06)",
  skelA: "#1f3e46", skelB: "#284952",
  danger: "#ffab9a", dangerBg: "rgba(255, 130, 108, 0.16)", ok: "#8fd3bd", okBg: "rgba(143, 211, 189, 0.15)", warn: "#efc26a", warnBg: "rgba(239, 194, 106, 0.15)",
  shadowSm: "0px 0px 0px 1px rgba(233, 243, 244, 0.06)",
  shadow: "0px 0px 0px 1px rgba(233, 243, 244, 0.06), 0px 14px 30px -18px rgba(0, 0, 0, 0.7)",
  shadowLg: "0px 0px 0px 1px rgba(233, 243, 244, 0.08), 0px 26px 50px -20px rgba(0, 0, 0, 0.75)",
  stampOn: "#f4f2ee",
};

export const palettes = { light, dark };
export type Colors = typeof light;

export const radius = { sm: 12, md: 20, lg: 28, pill: 999 };

/** الخطوط نفسها: IBM Plex Sans Arabic للنص و Alexandria للعناوين والأرقام الكبيرة (قريب من خط الشعار) */
export const font = {
  regular: "IBMPlexSansArabic_400Regular",
  medium: "IBMPlexSansArabic_500Medium",
  semibold: "IBMPlexSansArabic_600SemiBold",
  bold: "IBMPlexSansArabic_700Bold",
  display: "Alexandria_700Bold",
  displaySemi: "Alexandria_600SemiBold",
};

/** وزن الخط → اسم الملف (React Native ما يركّب الوزن على خط مخصص) */
export const weight = (w: 400 | 500 | 600 | 700 | 800 = 400) =>
  w >= 700 ? font.bold : w === 600 ? font.semibold : w === 500 ? font.medium : font.regular;

/** عرض المحتوى مثل .shell بالموقع */
export const SHELL_PAD = 18;
export const NAV_H = 76;
