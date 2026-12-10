import { Image } from "expo-image";
import { API_URL } from "@/lib/config";
import { T } from "./T";

/** شعار المحل: صورة مرفوعة (img:<id>) أو رمز/حرف */
export const isImgLogo = (t: string | null | undefined): t is string => !!t && t.startsWith("img:");
export const logoUrl = (t: string) => `${API_URL}/api/media/${t.slice(4)}`;

export function Logo({ text, name, fallback, size = 22, color = "#fff", round }: { text: string | null | undefined; name: string; fallback?: string; size?: number; color?: string; round?: boolean }) {
  if (isImgLogo(text)) {
    return <Image source={{ uri: logoUrl(text) }} style={{ width: "100%", height: "100%", borderRadius: round ? 999 : 0 }} contentFit="cover" accessibilityLabel={name} />;
  }
  return <T size={size} w={700} color={color} align="center" lh={1.1}>{text || fallback || name.slice(0, 1)}</T>;
}
