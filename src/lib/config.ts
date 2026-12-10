import Constants from "expo-constants";
import { Platform } from "react-native";

/** عنوان السيرفر (نفس الموقع). لما ننتقل لـ Supabase يتغير هنا بس.
 *  نسخة الويب المحلية (للمقارنة) تحكي مع نفس الأصل، والخادم المحلي يمرر /api للموقع. */
const local = Platform.OS === "web" && typeof location !== "undefined" && location.hostname === "localhost";
export const API_URL: string = local ? "" : ((Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://loyalty.gvr1.com");
