import { handler, ok } from "@/lib/api";
import { vapidPublicKey } from "@/lib/push";

/** المفتاح العام لإشعارات المتصفح (مو سري)، تطلبه واجهة AUMI Card وقت التفعيل */
export const GET = handler(async () => ok({ key: vapidPublicKey() }));
