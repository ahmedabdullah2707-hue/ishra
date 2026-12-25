-- تسجيل الزبون برقم الهاتف + رمز واتساب (بدون Supabase Auth حتى ما ينحسب ضمن حد المستخدمين الشهري)
-- شقة app04 (AUMI Card). يتنفّذ من بوابة المنصة بس (طريقة النشر بـ supabase/README.md).
-- الجداول مقفولة (RLS بدون سياسات)، وبس دالة app04-customer-auth توصلها بصلاحية app04_owner.

create table customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique check (phone ~ '^9647[0-9]{9}$'),
  name text check (name is null or char_length(name) between 2 and 40),
  phone_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table phone_otps (
  id bigint generated always as identity primary key,
  phone text not null,
  code_hash text not null,          -- HMAC-SHA256 للرمز، الرمز نفسه ما ينخزن
  attempts smallint not null default 0,
  expires_at timestamptz not null,
  used_at timestamptz,
  ip text,
  wa_message_id text,
  created_at timestamptz not null default now()
);
create index phone_otps_phone_idx on phone_otps (phone, created_at desc);
create index phone_otps_ip_idx on phone_otps (ip, created_at desc);

create table customer_sessions (
  token_hash text primary key,      -- SHA-256 للتوكن، التوكن نفسه بس بموبايل الزبون
  customer_id uuid not null references customers(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz
);
create index customer_sessions_customer_idx on customer_sessions (customer_id);

alter table customers enable row level security;
alter table phone_otps enable row level security;
alter table customer_sessions enable row level security;
revoke all on customers, phone_otps, customer_sessions from app04_user;

-- إصدار رمز جديد مع حدود الإرسال. القفل على الرقم يمنع طلبين بنفس اللحظة يعبرون الحد سوا.
-- يرجع: {status: ok, id} | {status: wait, seconds} | {status: limit}
create function otp_issue(p_phone text, p_ip text, p_hash text, p_ttl_minutes int default 10)
returns jsonb
language plpgsql
set search_path = app04, pg_temp
as $$
declare
  last_at timestamptz;
  n_hour int;
  n_day int;
  n_ip int;
  new_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('app04:otp:' || p_phone));

  select max(created_at) into last_at from phone_otps where phone = p_phone;
  if last_at is not null and last_at > now() - interval '60 seconds' then
    return jsonb_build_object('status', 'wait', 'seconds', ceil(extract(epoch from (last_at + interval '60 seconds' - now())))::int);
  end if;

  select count(*) into n_hour from phone_otps where phone = p_phone and created_at > now() - interval '1 hour';
  select count(*) into n_day from phone_otps where phone = p_phone and created_at > now() - interval '1 day';
  if n_hour >= 5 or n_day >= 10 then
    return jsonb_build_object('status', 'limit');
  end if;

  if p_ip is not null then
    select count(*) into n_ip from phone_otps where ip = p_ip and created_at > now() - interval '1 hour';
    if n_ip >= 20 then
      return jsonb_build_object('status', 'limit');
    end if;
  end if;

  -- الرموز القديمة لنفس الرقم تبطل
  update phone_otps set used_at = now() where phone = p_phone and used_at is null;

  insert into phone_otps (phone, code_hash, expires_at, ip)
  values (p_phone, p_hash, now() + make_interval(mins => p_ttl_minutes), p_ip)
  returning id into new_id;

  return jsonb_build_object('status', 'ok', 'id', new_id);
end;
$$;

-- إذا فشل الإرسال لواتساب: نحذف الرمز حتى ما ينحسب على الزبون
create function otp_discard(p_id bigint)
returns void
language sql
set search_path = app04, pg_temp
as $$ delete from phone_otps where id = p_id; $$;

-- التحقق من الرمز: ٥ محاولات للرمز الواحد، بعدها يبطل.
-- إذا صح: ينشأ الزبون (أول مرة) وتنفتح جلسة ١٢ شهر.
-- يرجع: {status: ok, needs_name} | {status: wrong, left} | {status: expired} | {status: locked}
create function otp_verify(p_phone text, p_hash text, p_session_hash text)
returns jsonb
language plpgsql
set search_path = app04, pg_temp
as $$
declare
  o phone_otps%rowtype;
  cust customers%rowtype;
begin
  select * into o from phone_otps
  where phone = p_phone and used_at is null and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if not found then
    return jsonb_build_object('status', 'expired');
  end if;

  if o.attempts >= 5 then
    update phone_otps set used_at = now() where id = o.id;
    return jsonb_build_object('status', 'locked');
  end if;

  if o.code_hash <> p_hash then
    update phone_otps set attempts = attempts + 1, used_at = case when attempts + 1 >= 5 then now() else null end where id = o.id;
    return jsonb_build_object('status', 'wrong', 'left', 4 - o.attempts);
  end if;

  update phone_otps set used_at = now() where id = o.id;

  insert into customers (phone, phone_verified_at) values (p_phone, now())
  on conflict (phone) do update set phone_verified_at = now()
  returning * into cust;

  insert into customer_sessions (token_hash, customer_id, expires_at)
  values (p_session_hash, cust.id, now() + interval '12 months');

  return jsonb_build_object('status', 'ok', 'needs_name', cust.name is null);
end;
$$;

-- تغيير اسم الزبون بجلسته
create function customer_set_name(p_session_hash text, p_name text)
returns boolean
language plpgsql
set search_path = app04, pg_temp
as $$
declare
  cid uuid;
begin
  update customer_sessions set last_seen_at = now()
  where token_hash = p_session_hash and expires_at > now()
  returning customer_id into cid;
  if cid is null then
    return false;
  end if;
  update customers set name = p_name where id = cid;
  return true;
end;
$$;

-- تنظيف يومي: الرموز الأقدم من يومين والجلسات المنتهية (الجدولة تطلب security definer)
create function otp_cleanup()
returns void
language sql
security definer
set search_path = app04, pg_temp
as $$
  delete from phone_otps where created_at < now() - interval '2 days';
  delete from customer_sessions where expires_at < now();
$$;
