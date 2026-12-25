/** المزيد: معلومات المحل، الموظفين، رمز QR، شاشة الكاشير، الشكاوي، المساعدة، والمظهر (نفس dashboard/more بالموقع) */
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { withDelay, withSpring, withTiming } from "react-native-reanimated";
import { DashScreen, dash } from "@/components/DashShell";
import { BellIcon, CardsIcon, QrIcon, SparkleIcon, StoreIcon, UsersIcon } from "@/components/Icons";
import { T } from "@/components/T";
import { ThemePicker } from "@/components/ThemePicker";
import { Card, Item, Press } from "@/components/ui";
import { useTheme } from "@/theme/theme";

export default function More() {
  const { c } = useTheme();
  const [open, setOpen] = useState(0);
  useFocusEffect(useCallback(() => { dash<{ open: number }>("more").then((r) => r.ok && setOpen(r.data.open)); }, []));
  const tone: Record<string, [string, string]> = { sky: [c.skyBg, c.sky], mint: [c.mintBg, c.mint], amber: [c.amberBg, c.amber], coral: [c.coralSoft, c.coral2], rose: [c.roseBg, c.rose] };
  const items: { tone: string; href: string; e: (col: string) => React.ReactNode; t: string; d: string }[] = [
    { tone: "coral", href: "/manager/card", e: (col) => <CardsIcon size={22} color={col} />, t: "تصميم البطاقة", d: "الأختام والجوائز والشكل" },
    { tone: "sky", href: "/manager/more/settings", e: (col) => <StoreIcon size={22} color={col} />, t: "معلومات المحل", d: "الاسم، الشعار، اللون، وقواعد الأختام" },
    { tone: "mint", href: "/manager/more/staff", e: (col) => <UsersIcon size={22} color={col} />, t: "الموظفين", d: "ضيف كاشير أو وقّف حساب" },
    { tone: "amber", href: "/manager/more/poster", e: (col) => <QrIcon size={22} color={col} />, t: "رمز QR لمحلك", d: "رابط محلك بالتطبيق، اطبعه أو شاركه" },
    { tone: "rose", href: "/manager/more/complaints", e: (col) => <BellIcon size={22} color={col} />, t: "شكاوي الزبائن", d: open > 0 ? `${open} مفتوحة تنتظر ردك` : "ملاحظات زبائنك على محلك" },
    { tone: "sky", href: "/manager/more/help", e: (col) => <SparkleIcon size={22} color={col} />, t: "المساعدة", d: "فيديوهات تعلّمك التطبيق، وتواصل ويانا" },
  ];
  return (
    <DashScreen title="المزيد" style={{ gap: 14 }}>
      <View style={{ gap: 12 }}>
        {items.map((i, k) => (
          <Item key={i.href + k} i={k}>
            <Press onPress={() => router.push(i.href as never)} scale={0.98} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderRadius: 24, backgroundColor: c.paper, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: tone[i.tone][0], alignItems: "center", justifyContent: "center" }}>{i.e(tone[i.tone][1])}</View>
              <View style={{ flex: 1 }}>
                <T size={17} w={700}>{i.t}</T>
                <T size={13} tone="ink2">{i.d}</T>
              </View>
              <T tone="ink2">‹</T>
            </Press>
          </Item>
        ))}
      </View>
      <Animated.View entering={revealIn}>
        <Card style={{ gap: 12 }}>
          <View>
            <T w={700}>المظهر</T>
            <T size={13} tone="ink2">نهاري، ليلي، أو حسب الجهاز</T>
          </View>
          <ThemePicker />
        </Card>
      </Animated.View>
    </DashScreen>
  );
}

const revealIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateY: 18 }] }, animations: { opacity: withDelay(100, withTiming(1, { duration: 400 })), transform: [{ translateY: withDelay(100, withSpring(0)) }] } };
};
