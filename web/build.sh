#!/bin/sh
# يصدّر واجهة الويب لـ web/dist (تنخدم من public بالموقع)
set -e
cd "$(dirname "$0")/.."
rm -rf web/dist
EXPO_PUBLIC_STORES=1 EXPO_OFFLINE=1 CI=1 npx expo export -p web --output-dir web/dist
cd web/dist
rm -f metadata.json
# الخطوط تطلع بمجلد اسمه node_modules، وبعض أدوات النشر تحذفه
mv assets/node_modules assets/pkg
grep -rl "/assets/node_modules/" . | xargs sed -i 's#/assets/node_modules/#/assets/pkg/#g'
mv index.html app.html
