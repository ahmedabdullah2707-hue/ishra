#!/bin/sh
# يركّب واجهة AUMI Card على كود الموقع: sh apply.sh <مجلد كود الموقع>
# ما يحذف ولا يغير شي من السيرفر، بس next.config والأيقونات والاسم وملفات public الجديدة.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); S=$1
[ -f "$S/src/lib/session.ts" ] || { echo "مو كود الموقع: $S"; exit 1; }
cp -R "$HERE/overlay/." "$S/"
rm -rf "$S/public/_expo" "$S/public/assets"
cp -R "$HERE/dist/." "$S/public/"
sed -i 's/ar: "ختّومة"/ar: "AUMI Card"/; s/en: "Khattoma"/en: "AUMI Card"/' "$S/src/lib/brand.ts"
for f in "src/app/layout.tsx" "src/app/manifest.ts" "src/app/admin/login/AdminLogin.tsx" "src/app/admin/login/page.tsx" "src/app/admin/(panel)/layout.tsx" "src/app/register-shop/RegisterShop.tsx" "public/sw.js"; do
  sed -i 's/ختّومة/AUMI Card/g' "$S/$f"
done
sed -i 's/#0f1f24/#12292f/g; s/#f4f2ee/#f6f2ea/g' "$S/src/app/manifest.ts"
echo "تم التركيب"
