/** أدوات الرسائل المشتركة: أنواع الجمهور وأيقوناتهم وألوانهم (AUD بالموقع) */
import { View } from "react-native";
import { ClockIcon, GiftIcon, MegaphoneIcon, StarIcon } from "./Icons";
import type { Period } from "@/lib/reminder-periods";
import { useTheme } from "@/theme/theme";

export type Audience = "all" | "inactive" | "near_reward" | "unredeemed";
export type ReminderSettings = { enabled: boolean; period: Period; message: string; bonusStamps: number; maxPerAbsence: number; gift: { kind: string; title: string; details?: string | null; validDays: number; stamps?: number } | null };

export function useAud() {
  const { c, mode } = useTheme();
  const tone = { coral: [c.coralSoft, mode === "dark" ? c.coral : c.coral2], sky: [c.skyBg, c.sky], amber: [c.amberBg, c.amber], mint: [c.mintBg, c.mint] } as const;
  const AUD: Record<Audience, { label: string; tone: keyof typeof tone; icon: (col: string) => React.ReactNode }> = {
    all: { label: "كل الزبائن", tone: "coral", icon: (col) => <MegaphoneIcon size={18} color={col} /> },
    inactive: { label: "الغايبين", tone: "sky", icon: (col) => <ClockIcon size={18} color={col} /> },
    near_reward: { label: "قريبين من الجائزة", tone: "amber", icon: (col) => <StarIcon size={18} color={col} /> },
    unredeemed: { label: "عندهم جائزة ما استلموها", tone: "mint", icon: (col) => <GiftIcon size={18} color={col} /> },
  };
  const Ic = ({ k, size = 38, r = 12 }: { k: Audience; size?: number; r?: number }) => {
    const [bg, fg] = tone[AUD[k].tone];
    return <View style={{ width: size, height: size, borderRadius: r, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>{AUD[k].icon(fg)}</View>;
  };
  return { AUD, Ic, tone };
}

