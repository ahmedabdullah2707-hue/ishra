import Constants from "expo-constants";
import { Platform } from "react-native";

/** عنوان السيرفر (نفس الموقع). لما ننتقل لـ Supabase يتغير هنا بس.
 *  نسخة الويب تنخدم من نفس السيرفر (loyalty.gvr1.com)، فتحكي ويا نفس الأصل وجلستها بالكوكي. */
export const API_URL: string = Platform.OS === "web" ? "" : ((Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://loyalty.gvr1.com");
