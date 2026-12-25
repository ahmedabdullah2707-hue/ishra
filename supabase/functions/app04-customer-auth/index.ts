// تسجيل الزبون برمز واتساب (WhatsApp Cloud API من ميتا مباشرة)
//
//   POST  /app04-customer-auth/send    { phone }          → { ok, devCode? }
//   POST  /app04-customer-auth/verify  { phone, code }    → { needsName, token }
//   PATCH /app04-customer-auth/me      { name }  + هيدر x-app-customer
//
// المتغيرات السرية مشتركة بين كل الشقق، فأسماؤنا تبدي بـ AUMI_:
//   AUMI_WA_TOKEN         توكن مستخدم النظام (System User) الدائم من Meta Business
//   AUMI_WA_PHONE_ID      Phone number ID لرقم الواتساب المخصص
//   AUMI_WA_TEMPLATE      اسم قالب المصادقة (افتراضي: aumi_otp)
//   AUMI_WA_LANG          لغة القالب (افتراضي: ar)
//   AUMI_OTP_PEPPER       نص عشوائي طويل (٣٢+ حرف) لتشفير الرموز
//   AUMI_OTP_DEV=1        وضع التجربة: إذا ماكو AUMI_WA_TOKEN يرجع الرمز بالرد. لا تشغله بالإنتاج.

import postgres from "npm:postgres@3.4.5";

const GRAPH = "https://graph.facebook.com/v25.0";
const TTL_MIN = 10;

const env = (k: string) => Deno.env.get(k) ?? "";
const db = postgres(env("SUPABASE_DB_URL"), { max: 2, prepare: false, idle_timeout: 10 });

/** كل قراءة وكتابة بصلاحية app04_owner بس، فما توصل لأي شقة ثانية */
// deno-lint-ignore no-explicit-any
const app = (fn: (q: any) => Promise<any>): Promise<any> =>
  // deno-lint-ignore no-explicit-any
  db.begin(async (q: any) => {
    await q`select set_config('search_path', 'app04, extensions', true)`;
    await q`set local role app04_owner`;
    return await fn(q);
  });

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, accept, x-client, x-app-customer, x-app-staff, authorization, apikey",
  "access-control-allow-methods": "POST, PATCH, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json; charset=utf-8" } });
const err = (error: string, status = 400) => json({ error }, status);

/** أي صيغة عراقية → 9647XXXXXXXXX (يقبل الأرقام العربية و +964 و 00964 و 07..) */
function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let d = raw
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("964")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^7\d{9}$/.test(d) ? "964" + d : null;
}

async function hmac(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return toHex(sig);
}
async function sha256(msg: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(msg)));
}
const toHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** ٦ أرقام عشوائية بتوزيع متساوي (بدون انحياز الباقي) */
function newCode(): string {
  const buf = new Uint32Array(1);
  const max = 4_294_000_000; // أكبر مضاعف لمليون أقل من 2^32
  do crypto.getRandomValues(buf); while (buf[0] >= max);
  return String(buf[0] % 1_000_000).padStart(6, "0");
}

function newToken(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const codeHash = (phone: string, code: string) => hmac(env("AUMI_OTP_PEPPER"), `${phone}:${code}`);

/** قالب المصادقة بزر «نسخ الرمز»: الرمز ينحط مرتين (بالنص وبالزر) */
async function sendWhatsApp(phone: string, code: string): Promise<{ ok: true; id?: string } | { ok: false; reason: string }> {
  const res = await fetch(`${GRAPH}/${env("AUMI_WA_PHONE_ID")}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${env("AUMI_WA_TOKEN")}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone,
      type: "template",
      template: {
        name: env("AUMI_WA_TEMPLATE") || "aumi_otp",
        language: { code: env("AUMI_WA_LANG") || "ar" },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    }),
  }).catch(() => null);

  if (!res) return { ok: false, reason: "network" };
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // بالسجل فقط (بدون الرمز). الزبون يشوف رسالة عامة.
    console.error("whatsapp send failed", res.status, JSON.stringify(body?.error ?? body));
    return { ok: false, reason: String(body?.error?.code ?? res.status) };
  }
  return { ok: true, id: body?.messages?.[0]?.id };
}

function clientIp(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  return xff ? xff.split(",")[0].trim() : null;
}

async function handleSend(req: Request) {
  const { phone: raw } = await req.json().catch(() => ({}));
  const phone = normalizePhone(raw);
  if (!phone) return err("رقم الهاتف غير صحيح. اكتبه مثل 0770 123 4567");

  const live = !!env("AUMI_WA_TOKEN") && !!env("AUMI_WA_PHONE_ID");
  const dev = !live && env("AUMI_OTP_DEV") === "1";
  if (!live && !dev) return err("خدمة الرسائل متوقفة مؤقتاً، جرّب بعد شوية", 503);
  if (!env("AUMI_OTP_PEPPER")) return err("خطأ بإعداد السيرفر", 500);

  const code = newCode();
  const hash = await codeHash(phone, code);
  const ip = clientIp(req);
  const [{ data }] = await app((q) => q`select otp_issue(${phone}, ${ip}, ${hash}, ${TTL_MIN}) as data`);
  if (data.status === "wait") return err(`انتظر ${data.seconds} ثانية قبل ما تطلب رمز جديد`, 429);
  if (data.status === "limit") return err("طلبت رموز هواية. جرّب بعد ساعة", 429);

  if (dev) return json({ ok: true, devCode: code });

  const sent = await sendWhatsApp(phone, code);
  if (!sent.ok) {
    await app((q) => q`select otp_discard(${data.id})`);
    // 131026 / 131030: الرقم ما يستلم رسائل واتساب
    if (sent.reason === "131026" || sent.reason === "131030") return err("هذا الرقم ما عليه واتساب. تأكد من الرقم", 400);
    return err("تعذر إرسال الرمز على واتساب، جرّب مرة ثانية", 502);
  }
  if (sent.id) await app((q) => q`update phone_otps set wa_message_id = ${sent.id!} where id = ${data.id}`);
  return json({ ok: true });
}

async function handleVerify(req: Request) {
  const { phone: raw, code } = await req.json().catch(() => ({}));
  const phone = normalizePhone(raw);
  if (!phone) return err("رقم الهاتف غير صحيح");
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return err("الرمز 6 أرقام");

  const token = newToken();
  if (!env("AUMI_OTP_PEPPER")) return err("خطأ بإعداد السيرفر", 500);
  const hash = await codeHash(phone, code);
  const session = await sha256(token);
  const [{ data }] = await app((q) => q`select otp_verify(${phone}, ${hash}, ${session}) as data`);
  switch (data.status) {
    case "ok":
      return json({ needsName: !!data.needs_name, token });
    case "wrong":
      return err(data.left > 0 ? `الرمز غلط. باقيلك ${data.left} محاولات` : "الرمز غلط. اطلب رمز جديد", 400);
    case "locked":
      return err("محاولات هواية. اطلب رمز جديد", 429);
    default:
      return err("الرمز منتهي. اطلب رمز جديد", 400);
  }
}

async function handleName(req: Request) {
  const token = req.headers.get("x-app-customer");
  if (!token) return err("سجّل دخول أول", 401);
  const { name: raw } = await req.json().catch(() => ({}));
  const name = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 40) return err("الاسم بين 2 و 40 حرف");

  const session = await sha256(token);
  const [{ data }] = await app((q) => q`select customer_set_name(${session}, ${name}) as data`);
  if (!data) return err("انتهت الجلسة، سجّل دخول من جديد", 401);
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  try {
    if (req.method === "POST" && path.endsWith("/send")) return await handleSend(req);
    if (req.method === "POST" && path.endsWith("/verify")) return await handleVerify(req);
    if (req.method === "PATCH" && path.endsWith("/me")) return await handleName(req);
    return err("غير موجود", 404);
  } catch (e) {
    console.error("app04-customer-auth", e instanceof Error ? e.message : e);
    return err("صار خطأ، جرّب مرة ثانية", 500);
  }
});
