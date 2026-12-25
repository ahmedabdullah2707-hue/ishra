/**
 * المتصفح يعيد حركة الدخول كل ما ترجع الشاشة من display:none (رجوع أو تبديل تبويب).
 * فأول ما تخلص الحركة نوقفها على هذا العنصر بالذات، وتصير مرة وحدة مثل الموبايل.
 * القاعدة مربوطة باسم الحركة: إذا نفس العنصر أخذ حركة ثانية (ختم جديد) تشتغل عادي.
 */
if (typeof document !== "undefined") {
  const known = new Set<string>();
  const sheet = document.head.appendChild(document.createElement("style"));
  document.addEventListener("animationend", (e) => {
    const el = e.target as HTMLElement, name = e.animationName;
    if (!/^[\w-]+$/.test(name) || !el.style?.animationName.includes(name)) return;
    if (!known.has(name)) {
      known.add(name);
      sheet.sheet?.insertRule(`[data-once="${name}"][style*="${name}"]{animation-name:none!important}`);
    }
    el.dataset.once = name;
  });
}
export {};
