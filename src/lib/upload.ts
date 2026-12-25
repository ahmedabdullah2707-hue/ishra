/**
 * اختيار صورة من الموبايل، قصها بالقياس المطلوب (تغطية من الوسط)، ضغطها، ورفعها (نفس uploadImage بالموقع).
 * يرجع رقم الصورة بالسيرفر وتنبيه إذا الصورة صغيرة أو قياسها مختلف.
 */
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";
import { API_URL } from "./config";
import { getToken } from "./session";

export async function pickAndUpload(w: number, h: number): Promise<{ id: string; warn: string | null } | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted && Platform.OS !== "web") throw new Error("اسمح للتطبيق يوصل للصور من الإعدادات");
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsEditing: false });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  const iw = a.width, ih = a.height;
  const scale = Math.max(w / iw, h / ih);
  const sw = Math.round(w / scale), sh = Math.round(h / scale);
  const crop = { originX: Math.round((iw - sw) / 2), originY: Math.round((ih - sh) / 2), width: sw, height: sh };
  let out = await manipulateAsync(a.uri, [{ crop }, { resize: { width: w, height: h } }], { compress: 0.86, format: SaveFormat.JPEG });
  let blob = await (await fetch(out.uri)).blob();
  if (blob.size > 600_000) {
    out = await manipulateAsync(a.uri, [{ crop }, { resize: { width: w, height: h } }], { compress: 0.7, format: SaveFormat.JPEG });
    blob = await (await fetch(out.uri)).blob();
  }
  let warn: string | null = null;
  if (iw < w * 0.75 || ih < h * 0.75) warn = `الصورة صغيرة (${iw}×${ih}) وممكن تطلع مشوشة. الأفضل ${w}×${h} أو أكبر.`;
  else if (Math.abs(iw / ih - w / h) > 0.06) warn = "قياس الصورة مختلف شوية، فقصّينا الأطراف حتى تطابق.";

  const headers: Record<string, string> = { "content-type": "image/jpeg" };
  if (Platform.OS !== "web") {
    headers["x-client"] = "app";
    const t = await getToken("staff");
    if (t) headers["x-app-staff"] = t;
  }
  const r = await fetch(`${API_URL}/api/dashboard/media`, { method: "POST", body: blob, headers });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "ما انرفعت الصورة");
  return { id: j.id, warn };
}
