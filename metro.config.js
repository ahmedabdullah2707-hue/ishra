/**
 * تطبيق الموبايل للزبون بس. شاشات المدير والكاشير تنشال من الحزمة نهائياً، مو مخفية.
 * نسخة الويب (web/build.sh) تشغّل EXPO_PUBLIC_STORES=1 فترجع الشاشات إلها.
 */
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
if (process.env.EXPO_PUBLIC_STORES !== "1") {
  const app = path.join(__dirname, "src", "app").replace(/[\\/.*+?^${}()|[\]]/g, "\\$&");
  const block = [new RegExp(`^${app}[\\\\/](manager|cashier)[\\\\/].*`), new RegExp(`^${app}[\\\\/]\\(auth\\)[\\\\/]staff-login\\.tsx$`)];
  config.resolver.blockList = [].concat(config.resolver.blockList ?? [], block);
}
module.exports = config;
