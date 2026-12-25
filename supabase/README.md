# شقة AUMI Card بسوبابيس (app04)

- **المشروع:** Small Apps (`owjjzzawkwreundsdqrv`). بيه تطبيقات ثانية (app01 و app02 و app03)، فلا تلمس شي خارج app04.
- **الجداول:** `customers` و `phone_otps` و `customer_sessions`، مقفولة على الكل، وبس الدالة توصلها.
- **الدالة:** `app04-customer-auth` (`/send` و `/verify` و `/me`)، بصلاحية `app04_owner` بس، و`verify_jwt = false` لأن عندها تحقق خاص بيها.
- **التنظيف:** مهمة يومية `app04:otp-cleanup`.

## التحديثات
لا تستعمل `supabase db push` ولا ترحيل مباشر. كل تحديث ملف جديد بمجلد `supabase/app04/` برقم جديد، وينشر من البوابة:

```sql
select platform.deploy(4, '0002_name', $mig$ ... $mig$, true);   -- تجربة جافة
select platform.deploy(4, '0002_name', $mig$ ... $mig$);         -- نشر، وياخذ نسخة احتياطية قبله
select * from platform.check_all();                              -- فحص كل الشقق
```

## المفاتيح السرية (Edge Functions ← Secrets)
مشتركة بين كل الشقق، فأسماؤنا تبدي بـ `AUMI_`:

| الاسم | شنو هو |
|---|---|
| `AUMI_WA_TOKEN` | توكن دائم من Meta Business (System User) |
| `AUMI_WA_PHONE_ID` | Phone number ID |
| `AUMI_OTP_PEPPER` | نص عشوائي طويل: `openssl rand -hex 32` |
| `AUMI_WA_TEMPLATE` | اختياري، الافتراضي `aumi_otp` |

بدونها الدالة ترد 503 وما ترسل شي.

## قالب الرسالة (مرة وحدة)
```bash
curl -X POST "https://graph.facebook.com/v25.0/<WABA_ID>/message_templates" \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"name":"aumi_otp","language":"ar","category":"authentication","message_send_ttl_seconds":600,
       "components":[{"type":"body","add_security_recommendation":true},
                     {"type":"footer","code_expiration_minutes":10},
                     {"type":"buttons","buttons":[{"type":"otp","otp_type":"copy_code","text":"نسخ الرمز"}]}]}'
```

## انتبه
التطبيق بعده يسجّل عن طريق loyalty.gvr1.com. جلسات app04 ما يعرفها الموقع، فلا ينربط التطبيق بالدالة إلا بعد نقل بيانات الزبائن والبطاقات لهنا.
