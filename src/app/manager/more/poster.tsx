/** رمز QR لمحلك ورابطه: يطبعه المدير أو يشاركه (نفس dashboard/poster بالموقع) */
import * as Clipboard from "expo-clipboard";
import * as Print from "expo-print";
import { useEffect, useState } from "react";
import { Platform, Share, View, type ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import { DashScreen, dash } from "@/components/DashShell";
import { Logo } from "@/components/Logo";
import { T } from "@/components/T";
import { Btn, Card, Skel } from "@/components/ui";
import { useTheme } from "@/theme/theme";

type P = { url: string; svg: string; name: string; color: string; logoText: string | null; stampsRequired: number; rewardText: string; signupBonus: number };

export default function Poster() {
  const { c } = useTheme();
  const [p, setP] = useState<P | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { dash<P>("poster").then((r) => r.ok && setP(r.data)); }, []);

  async function share() {
    if (!p) return;
    try {
      if (Platform.OS !== "web") {
        await Share.share({ title: p.name, message: `انضم لبطاقة الولاء مال ${p.name}\n${p.url}`, url: p.url });
        return;
      }
      await Clipboard.setStringAsync(p.url);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch { /* المستخدم سكّر المشاركة */ }
  }

  async function print() {
    if (!p) return;
    const logo = p.logoText && !p.logoText.startsWith("img:") ? p.logoText : p.name.slice(0, 1);
    const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>
      body{font-family:-apple-system,"Geeza Pro",Tahoma,sans-serif;text-align:center;padding:40px 24px;color:#1b1915}
      .logo{width:64px;height:64px;border-radius:15px;margin:0 auto;display:grid;place-items:center;color:#fff;font-size:30px;background:${p.color}}
      h1{font-size:30px;margin:14px 0 4px} .r{font-size:22px;font-weight:700;color:${p.color}}
      .qr{width:300px;height:300px;margin:22px auto} .qr svg{width:100%;height:100%}
      .s{font-size:20px;font-weight:600} .m{color:#5c6367}
    </style></head><body>
      <div class="logo">${logo}</div><h1>${p.name}</h1>
      <div class="r">كل ${p.stampsRequired} زيارات = ${p.rewardText}</div>
      <div class="qr">${p.svg}</div>
      <div class="s">امسح الرمز بكاميرا موبايلك</div>
      ${p.signupBonus > 0 ? `<div class="m" style="font-size:17px;margin-top:6px">وابدأ بـ${p.signupBonus === 1 ? " ختم هدية" : ` ${p.signupBonus} أختام هدية`} 🎁</div>` : ""}
      <div class="m" style="margin-top:18px;font-size:13px">أو قول للكاشير رقم هاتفك</div>
    </body></html>`;
    await Print.printAsync({ html }).catch(() => {});
  }

  return (
    <DashScreen title="رمز QR لمحلك" back={["/manager/more", "المزيد"]} style={{ gap: 16 }}>
      {!p ? (
        <View style={{ gap: 16 }}><Skel h={200} r={24} /><Skel h={480} r={32} /></View>
      ) : (
        <>
          <Card style={{ gap: 8 }}>
            <T w={700}>رابط محلك</T>
            <T size={13} tone="ink2">أي زبون يفتح هذا الرابط أو يمسح الرمز، ينضم لبطاقتك مباشرة. اطبع الرمز وحطه عالكاونتر، أو شارك الرابط بالواتساب والانستغرام.</T>
            <View style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.cream2 }}>
              <T size={13} selectable style={{ writingDirection: "ltr", textAlign: "left", fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, monospace" }) }}>{p.url}</T>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn sm onPress={print}>اطبع الرمز</Btn>
              <Btn kind="secondary" sm onPress={share}>{done ? "انتسخ ✓" : "شارك الرابط"}</Btn>
            </View>
          </Card>
          <View style={{ backgroundColor: c.paper, borderRadius: 32, paddingVertical: 23, paddingHorizontal: 21, alignItems: "center", boxShadow: c.shadow } as ViewStyle}>
            <View style={{ width: 64, height: 64, borderRadius: 15, backgroundColor: p.color, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              <Logo text={p.logoText} name={p.name} size={30} />
            </View>
            <T display w={700} size={30} lh={1.25} align="center" style={{ marginTop: 14, marginBottom: 4 }}>{p.name}</T>
            <T size={22} w={700} color={p.color} align="center">كل {p.stampsRequired} زيارات = {p.rewardText}</T>
            <View style={{ width: "100%", maxWidth: 300, aspectRatio: 1, marginVertical: 22, backgroundColor: "#fff" }}>
              <SvgXml xml={p.svg} width="100%" height="100%" />
            </View>
            <T size={20} w={600} align="center">امسح الرمز بكاميرا موبايلك</T>
            {p.signupBonus > 0 && <T size={17} tone="ink2" align="center" style={{ marginTop: 6 }}>وابدأ بـ{p.signupBonus === 1 ? " ختم هدية" : ` ${p.signupBonus} أختام هدية`} 🎁</T>}
            <T size={13} tone="ink2" style={{ marginTop: 18 }}>أو قول للكاشير رقم هاتفك</T>
          </View>
        </>
      )}
    </DashScreen>
  );
}
