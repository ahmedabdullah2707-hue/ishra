/* نسخة تجربة: نفس التطبيق، وبيانات وهمية جوّا الصفحة. ماكو سيرفر وماكو حساب. */
(function () {
  // تخزين المتصفح ممنوع ببعض الأماكن، فنبدله بذاكرة مؤقتة
  try { localStorage.setItem("aumi_t", "1"); localStorage.removeItem("aumi_t"); } catch (e) {
    var m = {}, ls = { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; } };
    Object.defineProperty(ls, "length", { get: function () { return Object.keys(m).length; } });
    try { Object.defineProperty(window, "localStorage", { value: ls, configurable: true }); } catch (x) {}
  }
  try { localStorage.setItem("ishra_customer", "web"); localStorage.setItem("lp_offline_queue", "[]"); } catch (e) {}

  /* ---- نهاري وليلي من زر التجربة ---- */
  var mm = window.matchMedia.bind(window), sys = mm("(prefers-color-scheme: dark)"), subs = [];
  var q = { media: "(prefers-color-scheme: dark)", matches: sys.matches, addEventListener: function (t, f) { subs.push(f); }, removeEventListener: function (t, f) { subs = subs.filter(function (x) { return x !== f; }); }, addListener: function (f) { subs.push(f); }, removeListener: function (f) { subs = subs.filter(function (x) { return x !== f; }); } };
  window.matchMedia = function (x) { return /prefers-color-scheme:\s*dark/.test(x) ? q : mm(x); };
  try { localStorage.setItem("lp_theme", "system"); } catch (e) {}
  addEventListener("aumi-theme", function () { q.matches = !q.matches; document.documentElement.classList.toggle("dark", q.matches); subs.forEach(function (f) { f({ matches: q.matches, media: q.media }); }); });

  /* ---- عنوان وتاريخ تصفح داخلي، حتى رابط الصفحة ما يتغير ---- */
  var origin = location.origin && location.origin !== "null" ? location.origin : "https://aumi.local";
  var stack = [{ path: "/", state: null }], at = 0;
  var norm = function (p) { p = String(p); var i = p.indexOf("://"); if (i > 0) p = p.slice(p.indexOf("/", i + 3)); return p.charAt(0) === "/" ? p : "/" + p; };
  var cur = function () { return new URL(stack[at].path, "https://a.b"); };
  window.__loc = { origin: origin, reload: function () { location.reload(); }, replace: function () {}, toString: function () { return this.href; } };
  ["pathname", "search", "hash"].forEach(function (k) { Object.defineProperty(window.__loc, k, { get: function () { return cur()[k]; } }); });
  Object.defineProperty(window.__loc, "href", { get: function () { return origin + stack[at].path; } });
  var pop = function () { dispatchEvent(new PopStateEvent("popstate", { state: stack[at].state })); };
  window.__hist = {
    get state() { return stack[at].state; }, get length() { return stack.length; },
    pushState: function (s, t, p) { stack = stack.slice(0, at + 1); stack.push({ path: p == null ? stack[at].path : norm(p), state: s }); at++; },
    replaceState: function (s, t, p) { stack[at] = { path: p == null ? stack[at].path : norm(p), state: s }; },
    go: function (n) { var to = Math.max(0, Math.min(stack.length - 1, at + n)); setTimeout(function () { if (to !== at) { at = to; pop(); } }, 0); },
    back: function () { this.go(-1); }, forward: function () { this.go(1); },
  };
  window.__nav = function (p) { stack.push({ path: p, state: null }); at = stack.length - 1; pop(); };

  /* ---- البيانات ---- */
  var D = __DATA__;
  var now = Date.now(), day = 864e5;
  var live = function (x) { return JSON.parse(JSON.stringify(x), function (k, v) { return typeof v === "string" && v.slice(0, 2) === "@@" ? new Date(now + +v.slice(2) * 36e5).toISOString() : typeof v === "string" && v.slice(0, 2) === "%%" ? new Date(now + +v.slice(2) * day).toISOString().slice(0, 10) : v; }); };
  D = live(D);
  var ME = "زينب", iso = function (d) { return new Date(Date.now() + d * day).toISOString(); };
  var cards = D.cards, home = D.R["/api/app/home"];
  var summary = function (c) {
    return { id: c.id, customerName: ME, customerPhone: "0770 000 0000", stamps: c.stamps, stampsRequired: c.stampsRequired, rewardText: c.rewardText, lastStampAt: c.last, joinedAt: iso(-90), rewards: c.gifts, stage: c.stage, stageCount: 1, cardsDone: c.done, offer: c.offer, merchant: { id: "m" + c.id, name: c.merchant.name, color: c.merchant.color, logoText: c.merchant.logoText } };
  };
  var wallet = function () { return cards.map(function (c) { return { id: c.id, stamps: c.stamps, stampsRequired: c.stampsRequired, rewardText: c.rewardText, rewards: c.gifts.length, offer: !!c.offer, lastStampAt: c.last, look: c.look, merchant: c.merchant }; }); };
  var byId = function (id) { return cards.filter(function (c) { return c.id === id; })[0] || cards[0]; };
  var auto = null, last = 0;
  var stamp = function (c, n) {
    clearTimeout(auto); last = Date.now();
    var bonus = c.offer ? c.offer.bonus : 0; c.offer = null; c.last = iso(0);
    c.log.unshift({ id: "x" + Math.random(), kind: "stamp", created_at: iso(0), amount: n || 1, voided: false });
    c.stamps += (n || 1) + bonus;
    var full = c.stamps >= c.stampsRequired;
    if (full) { c.stamps -= c.stampsRequired; c.done++; c.gifts = c.gifts.concat([{ id: "g" + c.id + c.done, text: c.rewardText, expiresAt: iso(30) }]); }
    return { bonus: bonus, full: full };
  };
  var openId = function () { var m = /^\/card\/([^/?]+)/.exec(stack[at].path); return m && m[1]; };
  var poke = function () { document.dispatchEvent(new Event("visibilitychange")); };
  window.__demo = {
    open: openId,
    stamp: function () { var id = openId(); if (!id) return false; stamp(byId(id)); poke(); return true; },
    complete: function () { var id = openId(); if (!id) return false; var c = byId(id); c.offer = null; stamp(c, c.stampsRequired - c.stamps); poke(); return true; },
    nav: window.__nav,
  };
  var gift = function (id) {
    var c = cards.filter(function (x) { return x.gifts.some(function (g) { return g.id === id; }); })[0] || cards[0], g = c.gifts.filter(function (x) { return x.id === id; })[0] || { text: c.rewardText, expiresAt: iso(5) };
    return { gift: { id: id, code: "DEMO000000", title: g.text, details: "أي طبق رئيسي من القائمة", source: "card", issuedAt: iso(-2), expiresAt: g.expiresAt, redeemedAt: null, status: "ready", merchant: { name: c.merchant.name, color: c.merchant.color, logoText: c.merchant.logoText } }, qr: D.svg };
  };
  function answer(url, method, body) {
    var p = url.split("?")[0], m, c;
    if (p === "/api/app/home") { home.cards = wallet(); home.me.name = ME; return home; }
    if ((m = /^\/api\/app\/card\/(.+)$/.exec(p))) { c = byId(m[1]); return { summary: summary(c), history: c.log }; }
    if ((m = /^\/api\/cards\/(.+)\/qr$/.exec(p))) {
      // كأن الموظف مسح الرمز بعد ٤ ثواني، حتى يبين الختم مثل الحقيقة
      c = byId(m[1]);
      if (Date.now() - last > 5000) auto = setTimeout(function () { if (openId() === c.id) { stamp(c); poke(); } }, 4000);
      return { svg: D.svg, exp: Date.now() / 1000 + 45 };
    }
    if ((m = /^\/api\/cards\/(.+)$/.exec(p))) return summary(byId(m[1]));
    if (p === "/api/app/rewards") {
      var rs = []; cards.forEach(function (x) { x.gifts.forEach(function (g) { rs.push({ id: g.id, membership_id: x.id, reward_text: g.text, expires_at: g.expiresAt, name: x.merchant.name, color: x.merchant.color, logo_text: x.merchant.logoText, details: null, source: "card" }); }); });
      return { redeemed: 4, rewards: rs, offers: cards.filter(function (x) { return x.offer; }).map(function (x) { return { membership_id: x.id, message: x.offer.message, bonus_stamps: x.offer.bonus, ends_at: x.offer.endsAt, name: x.merchant.name, color: x.merchant.color, logo_text: x.merchant.logoText }; }), cards: wallet() };
    }
    if ((m = /^\/api\/app\/gift\/(.+)$/.exec(p))) return gift(m[1]);
    if (/^\/api\/gifts\//.test(p)) return { status: "ready" };
    if (p === "/api/auth/otp/send") return { devCode: "123456" };
    if (p === "/api/auth/otp/verify") return { needsName: true };
    if (p === "/api/me") { if (body && body.name) ME = body.name; return {}; }
    if (p === "/api/staff/login") return { role: body && /^0?771/.test(body.phone || "") ? "cashier" : "manager" };
    if (p === "/api/staff/lookup") { c = cards[0]; return { ticket: c.id, summary: summary(c), isNew: false, method: body && body.token ? "qr" : "phone" }; }
    if (p === "/api/staff/stamp") { c = byId(body.ticket); m = stamp(c); return { summary: summary(c), newReward: m.full, bonus: m.bonus, completed: m.full }; }
    if (p === "/api/staff/redeem") { c = byId(body.ticket); m = c.gifts.filter(function (g) { return g.id === body.rewardId; })[0] || { text: c.rewardText }; c.gifts = c.gifts.filter(function (g) { return g.id !== body.rewardId; }); return { summary: summary(c), rewardText: m.text }; }
    if (p === "/api/dashboard/segments") return { inactive: 117, near_reward: 24, unredeemed: 12 };
    if (p === "/api/dashboard/broadcast") return { recipients: 486 };
    if (p === "/api/dashboard/campaigns") return { targets: 117 };
    if (p === "/api/push/key") return { key: null };
    if (p === "/api/app/help") return { tuts: [], mine: [], shops: cards.map(function (x) { return { id: x.id, name: x.merchant.name }; }) };
    if (p === "/api/app/staff-help") return { tuts: [] };
    if (D.R[p]) return D.R[p];
    return method === "GET" ? null : {};
  }
  var real = window.fetch;
  window.fetch = function (u, o) {
    var url = typeof u === "string" ? u : u.url;
    if (url.indexOf("/api/") !== 0) return real.apply(window, arguments);
    var body = null; try { body = o && o.body ? JSON.parse(o.body) : null; } catch (e) {}
    var r = answer(url, (o && o.method) || "GET", body);
    var res = new Response(JSON.stringify(r || { error: "غير متوفر بنسخة التجربة" }), { status: r ? 200 : 404, headers: { "content-type": "application/json" } });
    return new Promise(function (ok) { setTimeout(function () { ok(res); }, 140); });
  };

  /* ---- حركة بطيئة: نبطّئ ساعة الصفحة ---- */
  var k = 1, base = performance.now(), v0 = base, pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window);
  var vt = function (t) { return v0 + (t - base) * k; };
  window.__slow = function (n) { var t = pn(); v0 = vt(t); base = t; k = n; };
  performance.now = function () { return vt(pn()); };
  var d0 = Date.now() - pn();
  Date.now = function () { return Math.round(d0 + vt(pn())); };
  window.requestAnimationFrame = function (f) { return raf(function (t) { f(vt(t)); }); };
  window.setTimeout = function (f, d) { var a = [].slice.call(arguments, 2); return st.apply(null, [f, (d || 0) / k].concat(a)); };
  (function css() { if (document.getAnimations) document.getAnimations().forEach(function (a) { if (a.playbackRate !== k) a.playbackRate = k; }); raf(css); })();
})();
