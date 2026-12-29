# نسخة الويب (loyalty.gvr1.com)

نفس كود التطبيق، مصدّر للمتصفح، ويتركب فوق كود الموقع (Next.js) بدون ما يتغير السيرفر أو قاعدة البيانات.

1. `sh web/build.sh` يصدّر الواجهة لـ `web/dist`.
2. فرع `web-release` بيه الناتج الجاهز (`overlay` و `dist` و `apply.sh`).
3. على السيرفر: نسخة من `hbuilds/last-source`، بعدها `sh apply.sh <النسخة>`، بعدها بناء Node.js عادي (next، node 22).

- **الجلسة:** بالويب كوكي httpOnly من السيرفر، وبالموبايل توكن بخزنة الجهاز.
- **الرجوع للواجهة القديمة:** `AUMI_UI = false` بـ `next.config.ts` وابنِ من جديد. الصفحات القديمة ما انحذفت.
- **باقية مثل ما هي:** `/admin` و `/privacy` و `/register-shop` وكل `/api`.

## الفرق بين الويب وتطبيق الموبايل
- **الموبايل للزبون بس.** `metro.config.js` يشيل شاشات المدير والكاشير ودخول الموظف من الحزمة، و `package.json` (`expo.autolinking.exclude`) يشيل مكتباتها الأصلية (الكاميرا والصور والطباعة…)، فالتطبيق ما يطلب صلاحية كاميرا.
- **الويب بيه كلشي.** `EXPO_PUBLIC_STORES=1` يرجّع الشاشات (موجود بـ `web/build.sh` و `npm run web`).
- **مقارنة شكل الموبايل بالويب بالصور:** صدّر الويب ويا `EXPO_PUBLIC_NATIVE_LOOK=1`، يرسم الظلال والمنقط والأوراق السفلية بنفس طريقة الموبايل.
- **رمز QR المحل يفتح التطبيق:** ملف أبل بـ `overlay/public/.well-known`. بالآيفون مطفّية هسه: لازم تتفعل Associated Domains على `com.jifaralab.ishra` بحساب أبل ويتجدد البروفايل، وبعدها يرجع `"associatedDomains": ["applinks:loyalty.gvr1.com"]` لـ `ios` بـ `app.json`. أندرويد يحتاج `assetlinks.json` ويا بصمة التوقيع بعد أول بناء.
