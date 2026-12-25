/** معلومات المحل: الاسم والنوع واللون والشعار وقواعد البرنامج، مع معاينة البطاقة (نفس SettingsForm بالموقع) */
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View, type ViewStyle } from "react-native";
import { DashScreen, dash, useMerchant } from "@/components/DashShell";
import { Logo, isImgLogo } from "@/components/Logo";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { T } from "@/components/T";
import { Alert, Btn, Card, Chips, Field, Input, Press, Select, Skel, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { pickAndUpload } from "@/lib/upload";
import { useTheme } from "@/theme/theme";

type F = { name: string; category: string; color: string; logoText: string; stampsRequired: number; rewardText: string; signupBonus: number; cooldownMinutes: number; rewardValidDays: number };
const COLORS = ["#0f5c4d", "#1d4f8a", "#6d28d9", "#9a3412", "#b42318", "#a16207", "#334155", "#be185d"];
const ICONS = ["☕", "🍔", "🦷", "💆", "🩺", "🌯", "🍕", "🍰", "🧃", "🛍️", "✂️", "💈", "🍦"];

export default function Settings() {
  const [f, setF] = useState<F | null>(null);
  useEffect(() => { dash<F>("settings").then((r) => r.ok && setF(r.data)); }, []);
  return (
    <DashScreen title="معلومات المحل" back={["/manager/more", "المزيد"]}>
      {f ? <Form initial={f} /> : <View style={{ gap: 16 }}><Skel h={420} r={24} /><Skel h={200} r={24} /></View>}
    </DashScreen>
  );
}

function Form({ initial }: { initial: F }) {
  const { c } = useTheme();
  const toast = useToast();
  const { reload } = useMerchant();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }));

  async function onLogo() {
    setUploading(true);
    try {
      const r = await pickAndUpload(256, 256);
      if (r) set("logoText", `img:${r.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    const r = await api("/api/dashboard/program", { ...f, logoText: f.logoText || null }, "PATCH");
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "تم الحفظ. التغييرات تظهر للزبائن فوراً." } : { ok: false, text: r.error });
    if (r.ok) reload();
  }

  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 16 }}>
        <Card style={{ gap: 12 }}>
          <T w={700}>معلومات المحل</T>
          <Field label="اسم المحل"><Input sm value={f.name} onChangeText={(v) => set("name", v)} /></Field>
          <Field label="النوع"><Input sm value={f.category} onChangeText={(v) => set("category", v)} placeholder="كافيه، مطعم…" /></Field>
          <Field label="اللون">
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {COLORS.map((col) => {
                const on = f.color === col;
                return (
                  <Press key={col} accessibilityLabel={col} onPress={() => set("color", col)} scale={0.9} style={{
                    width: 38, height: 38, borderRadius: 19, backgroundColor: col, borderWidth: 3, borderColor: c.paper,
                    boxShadow: `0px 0px 0px ${on ? 2.5 : 1.5}px ${on ? c.ink : c.line}`, transform: [{ scale: on ? 1.08 : 1 }],
                  } as ViewStyle} />
                );
              })}
            </View>
          </Field>
          <Field label="الشعار">
            <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
              <Press onPress={onLogo} disabled={uploading} scale={0.96} style={{ width: 92, height: 92, borderRadius: 26, overflow: "hidden", backgroundColor: f.color, alignItems: "center", justifyContent: "center", boxShadow: c.shadowSm } as ViewStyle}>
                <Logo text={f.logoText} name={f.name || "؟"} size={40} />
                <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 4, paddingBottom: 6, backgroundColor: "rgba(0,0,0,.45)" }}>
                  <T size={11} color="#fff" align="center" lh={1.4}>{uploading ? "يرفع…" : isImgLogo(f.logoText) ? "غيّر" : "ارفع شعارك"}</T>
                </View>
              </Press>
              <View style={{ flex: 1, gap: 6 }}>
                <T size={13} tone="ink2">صورة مربعة (256×256 أو أكبر). تطلع على البطاقة وبكل مكان.</T>
                <Chips value={ICONS.includes(f.logoText) ? f.logoText : null} onChange={(i) => set("logoText", i)} options={ICONS.map((i) => [i, i] as [string, string])} size={18} />
                <T size={13} tone="ink2">أو اختار رمز إذا ما عندك شعار</T>
              </View>
            </View>
          </Field>
        </Card>

        <Card style={{ gap: 12 }}>
          <T w={700}>قواعد البرنامج</T>
          <Field label="أقل وقت بين ختمين لنفس الزبون">
            <Select sm value={String(f.cooldownMinutes)} onChange={(v) => set("cooldownMinutes", Number(v))} title="أقل وقت بين ختمين"
              options={[[0, "بدون حد"], [30, "نص ساعة"], [60, "ساعة"], [180, "3 ساعات"], [720, "12 ساعة"], [1440, "يوم كامل"]].map(([v, l]) => [String(v), String(l)] as [string, string])} />
          </Field>
          <Field label="صلاحية المكافأة">
            <Select sm value={String(f.rewardValidDays)} onChange={(v) => set("rewardValidDays", Number(v))} title="صلاحية المكافأة"
              options={[[30, "شهر"], [60, "شهرين"], [90, "3 أشهر"], [180, "6 أشهر"], [365, "سنة"]].map(([v, l]) => [String(v), String(l)] as [string, string])} />
          </Field>
          <Press onPress={() => router.navigate("/manager/card")} scale={0.98} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, backgroundColor: c.cream2 }}>
            <T size={24} lh={1.3}>🃏</T>
            <View style={{ flex: 1 }}>
              <T w={700}>تصميم البطاقات والجوائز</T>
              <T size={13} tone="ink2">شكل البطاقة، عدد الأختام، مواقع الجوائز، والبطاقات المتتالية</T>
            </View>
            <T>‹</T>
          </Press>
        </Card>
      </View>

      <View style={{ gap: 12 }}>
        <T size={13} tone="ink2">هيج تظهر البطاقة للزبون</T>
        <LoyaltyCard
          name={f.name || "اسم المحل"} color={f.color} logoText={f.logoText || null}
          stamps={Math.min(f.signupBonus, Math.max(1, f.stampsRequired - 1))} stampsRequired={Math.max(2, Math.min(30, f.stampsRequired || 2))}
          rewardText={f.rewardText || "المكافأة"} rewardsCount={0}
        />
        {msg && <Alert kind={msg.ok ? "ok" : "error"}>{msg.text}</Alert>}
        <Btn loading={busy} disabled={busy} onPress={save}>حفظ التغييرات</Btn>
      </View>
    </View>
  );
}
