/** الموظفين: القائمة، الإيقاف والتفعيل، الحد اليومي وكلمة المرور، وإضافة موظف (نفس StaffManager بالموقع) */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View, type ViewStyle } from "react-native";
import { DashScreen, dash } from "@/components/DashShell";
import { T } from "@/components/T";
import { Alert, Btn, Card, Field, Input, Select, Skel, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import { useTheme } from "@/theme/theme";

type Row = { id: string; name: string; phone: string; role: "cashier" | "manager"; dailyLimit: number; active: boolean; stamps7: number; flagged7: number; phoneShare: number };

export default function Staff() {
  const { c } = useTheme();
  const [d, setD] = useState<{ staff: Row[]; meId: string } | null>(null);
  const load = useCallback(async () => {
    const r = await dash<{ staff: Row[]; meId: string }>("staff");
    if (r.ok) setD(r.data);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", password: "", role: "cashier" as "cashier" | "manager", dailyLimit: 150 });
  const [edit, setEdit] = useState<{ id: string; dailyLimit: number; password: string } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    const r = await api("/api/dashboard/staff", form);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: `تمت إضافة ${form.name}. يدخل من «دخول المحل» برقمه وكلمة المرور.` });
    setForm({ name: "", phone: "", password: "", role: "cashier", dailyLimit: 150 });
    setAdding(false);
    load();
  }
  async function patch(id: string, data: Record<string, unknown>, okText: string) {
    setBusy(true);
    const r = await api(`/api/dashboard/staff/${id}`, data, "PATCH");
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
    if (r.ok) {
      setEdit(null);
      load();
    }
  }

  return (
    <DashScreen title="الموظفين" back={["/manager/more", "المزيد"]} refresh={load} style={{ gap: 14 }}>
      {msg && <Alert kind={msg.ok ? "ok" : "error"}>{msg.text}</Alert>}
      {!d ? (
        <View style={{ gap: 10 }}><Skel h={140} r={18} /><Skel h={140} r={18} /></View>
      ) : (
        <View style={{ gap: 10 }}>
          {d.staff.map((s) => (
            <View key={s.id} style={{ backgroundColor: c.paper, borderRadius: 18, padding: 14, opacity: s.active ? 1 : 0.55, boxShadow: `${c.shadowSm}, 0px 0px 0px 1px ${c.lineSoft}` } as ViewStyle}>
              <View style={{ gap: 10 }}>
                <View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                    <T w={700}>{s.name}</T>
                    <Tag>{s.role === "manager" ? "مدير" : "كاشير"}</Tag>
                    {!s.active && <Tag kind="void">موقوف</Tag>}
                  </View>
                  <T size={13} tone="ink2" style={{ writingDirection: "ltr", textAlign: "right" }}>{s.phone}</T>
                </View>
                <View>
                  <T size={13}>آخر ٧ أيام: <T size={13} w={700}>{s.stamps7}</T> ختم · حد يومي {s.dailyLimit}</T>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <T size={13} tone="ink2">{s.phoneShare}٪ بدون QR</T>
                    {s.flagged7 > 0 && <Tag kind="flag">⚠ {s.flagged7} للمراجعة</Tag>}
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Btn kind="secondary" sm onPress={() => setEdit({ id: s.id, dailyLimit: s.dailyLimit, password: "" })}>تعديل</Btn>
                  {s.id !== d.meId && (
                    <Btn kind={s.active ? "danger" : "secondary"} sm disabled={busy} onPress={() => patch(s.id, { active: !s.active }, s.active ? `تم إيقاف ${s.name}` : `تم تفعيل ${s.name}`)}>
                      {s.active ? "إيقاف" : "تفعيل"}
                    </Btn>
                  )}
                </View>
              </View>
              {s.phoneShare >= 50 && s.stamps7 >= 10 && (
                <View style={{ marginTop: 10 }}><Alert kind="warn">أكثر من نص أختام هذا الموظف بدون مسح QR. تأكد من أرقام الفواتير.</Alert></View>
              )}
              {edit?.id === s.id && (
                <View style={{ gap: 14, marginTop: 12 }}>
                  <Field label="الحد اليومي للأختام">
                    <Input sm ltr keyboardType="number-pad" value={String(edit.dailyLimit)} onChangeText={(v) => setEdit({ ...edit, dailyLimit: Number(v.replace(/\D/g, "")) || 0 })} />
                  </Field>
                  <Field label="كلمة مرور جديدة (اختياري)">
                    <Input sm ltr secureTextEntry autoComplete="new-password" value={edit.password} onChangeText={(v) => setEdit({ ...edit, password: v })} />
                  </Field>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Btn sm disabled={busy} onPress={() => patch(s.id, { dailyLimit: edit.dailyLimit, ...(edit.password ? { password: edit.password } : {}) }, "تم الحفظ")}>حفظ</Btn>
                    <Btn kind="ghost" sm onPress={() => setEdit(null)}>إلغاء</Btn>
                  </View>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {!adding ? (
        <Btn onPress={() => setAdding(true)} style={{ maxWidth: 320 }}>+ إضافة موظف</Btn>
      ) : (
        <Card style={{ gap: 12 }}>
          <T w={700}>موظف جديد</T>
          <Field label="الاسم"><Input sm value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} /></Field>
          <Field label="رقم الهاتف"><Input sm ltr keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} placeholder="0770 123 4567" /></Field>
          <Field label="كلمة المرور (٨ أحرف، أرقام وحروف)"><Input sm ltr secureTextEntry autoComplete="new-password" value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} /></Field>
          <Field label="الصلاحية">
            <Select sm value={form.role} onChange={(v) => setForm({ ...form, role: v })} title="الصلاحية"
              options={[["cashier", "كاشير — يضيف أختام ويسلم مكافآت"], ["manager", "مدير — كل شي + اللوحة والإلغاء"]]} />
          </Field>
          <Field label="الحد اليومي للأختام"><Input sm ltr keyboardType="number-pad" value={String(form.dailyLimit)} onChangeText={(v) => setForm({ ...form, dailyLimit: Number(v.replace(/\D/g, "")) || 0 })} /></Field>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn sm disabled={busy} onPress={add}>إضافة</Btn>
            <Btn kind="ghost" sm onPress={() => setAdding(false)}>إلغاء</Btn>
          </View>
        </Card>
      )}
    </DashScreen>
  );
}
