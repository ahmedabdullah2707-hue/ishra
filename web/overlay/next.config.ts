import type { NextConfig } from "next";

/**
 * واجهة AUMI Card (نفس كود تطبيق الموبايل، مصدّرة للويب) تنخدم من public/app.html،
 * والسيرفر وقاعدة البيانات و /admin و /privacy و /register-shop مثل ما هم.
 * الرجوع للواجهة القديمة: AUMI_UI = false وابنِ من جديد. صفحاتها كلها بعدها موجودة بـ src/app.
 */
const AUMI_UI = true;
const SCREENS = [
  "/", "/welcome", "/login", "/staff-login", "/notifications", "/profile", "/help",
  "/rewards", "/rewards/:path*", "/card/:path*", "/m/:path*",
  "/cashier", "/cashier/:path*", "/manager", "/manager/:path*",
];
const forever = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

const nextConfig: NextConfig = {
  // web-push يحتاج مكتبات Node الأصلية، فما نجمّعه
  serverExternalPackages: ["web-push"],
  // الصفحات اللي انفتحت تبقى بالذاكرة شوية، فالرجوع لها يصير فوري
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  async redirects() {
    const to = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      // تصفح المحلات انشال: الزبون ينضم من QR المحل
      to("/explore", "/"),
      // روابط الواجهة القديمة المحفوظة عند الموظفين
      ...(AUMI_UI
        ? [
            to("/staff", "/cashier"), to("/staff/help", "/cashier/help"),
            to("/dashboard", "/manager"), to("/dashboard/card", "/manager/card"), to("/dashboard/customers", "/manager/customers"),
            to("/dashboard/messages", "/manager/messages"), to("/dashboard/messages/new", "/manager/messages/new"),
            to("/dashboard/broadcast", "/manager/messages/new"), to("/dashboard/campaigns", "/manager/messages/new"),
            to("/dashboard/staff", "/manager/more/staff"), to("/dashboard/settings", "/manager/more/settings"),
            to("/dashboard/poster", "/manager/more/poster"), to("/dashboard/complaints", "/manager/more/complaints"),
            to("/dashboard/help", "/manager/more/help"), to("/dashboard/more", "/manager/more"),
          ]
        : []),
    ];
  },
  async rewrites() {
    return { beforeFiles: AUMI_UI ? SCREENS.map((source) => ({ source, destination: "/app.html" })) : [], afterFiles: [], fallback: [] };
  },
  async headers() {
    // أسماء الملفات بيها بصمة المحتوى، فتنحفظ بالجهاز للأبد
    return [
      { source: "/_expo/static/:path*", headers: forever }, { source: "/assets/:path*", headers: forever },
      // أبل تقرا هالملف حتى رمز QR المحل يفتح التطبيق بدل المتصفح
      { source: "/.well-known/apple-app-site-association", headers: [{ key: "Content-Type", value: "application/json" }] },
    ];
  },
};

export default nextConfig;
