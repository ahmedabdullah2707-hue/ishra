/** أدوات ألوان بدل color-mix() اللي ما يدعمه React Native */
function parse(hex: string): [number, number, number, number] {
  const h = hex.trim();
  const m = h.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const [r, g, b, a = "1"] = m[1].split(",").map((x) => x.trim());
    return [+r, +g, +b, +a];
  }
  let x = h.replace("#", "");
  if (x.length === 3) x = x.split("").map((ch) => ch + ch).join("");
  const n = parseInt(x.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, x.length === 8 ? parseInt(x.slice(6), 16) / 255 : 1];
}

/** نفس color-mix(in srgb, A pa%, B pb%): النسب تتطبع ومجموعها يصير الشفافية */
export function colorMix(a: string, pa: number, b: string, pb: number) {
  const A = parse(a), B = parse(b);
  const total = pa + pb;
  const wa = pa / total, wb = pb / total;
  const ch = (i: number) => Math.round(A[i] * wa + B[i] * wb);
  const alpha = Math.min(1, total / 100) * (A[3] * wa + B[3] * wb);
  return `rgba(${ch(0)}, ${ch(1)}, ${ch(2)}, ${+alpha.toFixed(3)})`;
}

/** لون بشفافية (مثل color-mix مع transparent) */
export const alpha = (c: string, a: number) => {
  const [r, g, b] = parse(c);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/** نفس filter: saturate(0.4) على لون أو تدرج كامل (هدية مستلمة أو منتهية) */
export function mute(css: string, k = 0.4) {
  return css.replace(/#[0-9a-f]{6}\b|rgba?\([^)]*\)/gi, (x) => {
    const [r, g, b, a] = parse(x);
    const l = 0.213 * r + 0.715 * g + 0.072 * b;
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(l + (v - l) * k)));
    return `rgba(${f(r)}, ${f(g)}, ${f(b)}, ${a})`;
  });
}
