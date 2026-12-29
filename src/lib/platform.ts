import { Platform } from "react-native";

/** شاشات المحلات (مدير وكاشير) موجودة بهالنسخة؟ بالويب بس. تطبيق الموبايل للزبون لحاله (نفس الشرط بـ metro.config.js) */
export const STORES = process.env.EXPO_PUBLIC_STORES === "1";

/**
 * الموبايل ما عنده كل تأثيرات CSS: الآيفون يهمل filter (ظل وتمويه)، وأندرويد ما عنده backdrop-filter، والاثنين يرسمون border المنقط بشكل ثاني.
 * بهالحالات نرسم التأثير بأنفسنا حتى يطلع مثل الويب.
 * EXPO_PUBLIC_NATIVE_LOOK=1 يشغّل رسمة الموبايل بالمتصفح، حتى نقارن الاثنين بالصور.
 */
export const NATIVE_LOOK = Platform.OS !== "web" || process.env.EXPO_PUBLIC_NATIVE_LOOK === "1";
