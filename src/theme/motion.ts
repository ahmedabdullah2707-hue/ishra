/**
 * نظام الحركة: المصدر الوحيد لكل مدة ومنحنى بالتطبيق. لا تكتب stiffness أو duration داخل الشاشات.
 *
 * القواعد:
 * - الواجهة هادئة وبدون ارتداد: تبدي بسرعة وتوقف بنعومة.
 * - الضربة (HIT) بس للختم والجائزة، حتى تبقى مميزة.
 * - الخروج أسرع من الدخول. القريب يتحرك قبل البعيد.
 * - ماكو حركة تتكرر طول الوقت، إلا تذكير خفيف للهدية (Nudge).
 *
 * الدخول CSS animation (Reanimated 4): بالمتصفح يشتغل على كرت الشاشة، وبالموبايل على خيط الواجهة.
 * دوال entering المخصصة ما تشتغل بالمتصفح، فلا ترجعون لها.
 */
import { AccessibilityInfo, type ViewStyle } from "react-native";
import { cubicBezier, Easing } from "react-native-reanimated";

const CURVE = {
  /** وصول: يبدي سريع ويوقف بنعومة */
  out: [0.16, 1, 0.3, 1],
  /** انتقال من مكان لمكان: البطاقة والحبة والقلبة */
  move: [0.3, 0, 0, 1],
  /** الأوراق السفلية (منحنى iOS) */
  sheet: [0.32, 0.72, 0, 1],
  /** خروج: يتسارع ويطلع */
  exit: [0.4, 0, 1, 1],
} as const;

export const EASE = {
  out: Easing.bezier(...CURVE.out),
  move: Easing.bezier(...CURVE.move),
  sheet: Easing.bezier(...CURVE.sheet),
  exit: Easing.bezier(...CURVE.exit),
};

export const DUR = { tap: 110, exit: 160, quick: 220, base: 320, enter: 460, move: 480 } as const;

export const ARRIVE = { duration: DUR.enter, easing: EASE.out };
export const GLIDE = { duration: DUR.base, easing: EASE.move };
export const MOVE = { duration: DUR.move, easing: EASE.move };
export const LEAVE = { duration: DUR.exit, easing: EASE.exit };
export const SHEET_IN = { duration: 440, easing: EASE.sheet };
export const SHEET_OUT = { duration: 260, easing: EASE.sheet };
/** يرجع لمكانه بعد السحب بالإصبع، وياخذ سرعة الإصبع */
export const SETTLE = { stiffness: 380, damping: 38, mass: 1 };
/** ضربة الختم والجائزة بس */
export const HIT = { stiffness: 520, damping: 20, mass: 0.9 };

/** التتابع: بين عنصر واللي بعده، ويوقف بعد الثامن حتى القوائم الطويلة ما تتأخر */
export const STEP = 42;
export const stagger = (i: number) => Math.min(i, 8) * STEP;

type From = { x?: number; y?: number; s?: number; r?: number };
const cache = new Map<string, ViewStyle>();

/** اللي مفعّل «تقليل الحركة» بجهازه: كل دخول يصير ظهور هادئ بمكانه */
let calm = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { calm = v; }).catch(() => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => { calm = v; cache.clear(); });

/** دخول بالـ CSS. نفس الأرقام ترجع نفس الكائن حتى الحركة ما تعيد مع كل رسمة */
function css(from: From, delay: number, dur: number = DUR.enter, fade = true, curve: keyof typeof CURVE = "out"): ViewStyle {
  if (calm) { from = {}; fade = true; }
  const key = [from.x, from.y, from.s, from.r, delay, dur, fade, curve].join();
  const [a, b, c, d] = CURVE[curve];
  let st = cache.get(key);
  if (!st) {
    const t = (f: From) => [
      ...(from.x != null ? [{ translateX: f.x ?? 0 }] : []),
      ...(from.y != null ? [{ translateY: f.y ?? 0 }] : []),
      ...(from.s != null ? [{ scale: f.s ?? 1 }] : []),
      ...(from.r != null ? [{ rotate: `${f.r ?? 0}deg` }] : []),
    ];
    const has = t(from).length > 0;
    st = {
      animationName: {
        from: { ...(fade ? { opacity: 0 } : null), ...(has ? { transform: t(from) } : null) },
        to: { ...(fade ? { opacity: 1 } : null), ...(has ? { transform: t({}) } : null) },
      },
      animationDuration: `${dur}ms`,
      animationDelay: `${delay}ms`,
      animationTimingFunction: cubicBezier(a, b, c, d),
      animationFillMode: "backwards",
    } as unknown as ViewStyle;
    cache.set(key, st);
  }
  return st;
}

export const enter = {
  /** عناصر القوائم والكروت */
  up: (i = 0, delay = 0) => css({ y: 16 }, delay + stagger(i)),
  /** تنبيه أو سطر ينزل من فوق */
  down: (delay = 0) => css({ y: -10 }, delay, DUR.base),
  /** خطوة لقدام (1) أو رجوع (-1). بالعربي القدام من اليسار */
  step: (dir: number) => css({ x: dir * -28 }, 0, 380),
  /** صفحة جديدة بالمتصفح (بالموبايل النظام يحركها) */
  push: () => css({ x: -34 }, 0, 420),
  /** أيقونة أو ختم أو رمز QR */
  scale: (i = 0, delay = 0) => css({ s: 0.86 }, delay + stagger(i), 360),
  fade: (delay = 0) => css({}, delay, DUR.quick),
  /** شريط ثابت بأسفل الشاشة */
  bar: (delay = 0) => css({ y: 90 }, delay, DUR.move, false),
};

/** ألوان تتبدل بنعومة (زر ينفتح، خيار يتحدد) */
export const soften = { transitionProperty: ["backgroundColor", "borderColor", "opacity"], transitionDuration: "200ms", transitionTimingFunction: "ease" } as unknown as ViewStyle;

/** ختم جديد على بطاقة صغيرة: ينزل بسرعة، ينضغط، ويثبت */
export const STAMP_GAP = 420;
const hits = new Map<number, ViewStyle>();
export function stampHit(order = 0): ViewStyle {
  let st = hits.get(order);
  if (!st) {
    st = {
      animationName: {
        "0%": { opacity: 0, transform: [{ scale: 1.9 }] },
        "45%": { opacity: 1, transform: [{ scale: 0.9 }] },
        "100%": { opacity: 1, transform: [{ scale: 1 }] },
      },
      animationDuration: "420ms",
      animationDelay: `${160 + order * STAMP_GAP}ms`,
      animationTimingFunction: cubicBezier(0.5, 0, 0.2, 1),
      animationFillMode: "backwards",
    } as unknown as ViewStyle;
    hits.set(order, st);
  }
  return st;
}

/** تذكير خفيف بهدية تنتظر: هزة صغيرة وحدة كل 6 ثواني، والباقي سكون */
export const NUDGE = {
  animationName: {
    "0%": { transform: [{ rotate: "0deg" }] }, "3%": { transform: [{ rotate: "-7deg" }] }, "6.5%": { transform: [{ rotate: "5deg" }] },
    "10%": { transform: [{ rotate: "-2deg" }] }, "13%": { transform: [{ rotate: "0deg" }] }, "100%": { transform: [{ rotate: "0deg" }] },
  },
  animationDuration: "6000ms", animationDelay: "1400ms", animationIterationCount: "infinite", animationTimingFunction: "ease-in-out",
} as unknown as ViewStyle;
