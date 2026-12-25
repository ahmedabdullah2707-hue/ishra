/**
 * خط زمني واحد (بالثواني) يحرّك كل قطعة: القطعة تسأل «وين مكاني بهالثانية؟».
 * هيج نكدر نمشي لقدام ولورا ونوقف بالنص، وكل الحساب على خيط الواجهة.
 */
export const E = { linear: 0, out: 1, inOut: 2, in: 3, pop: 4, hit: 5, spring: 6, inFast: 7, outSoft: 8, morph: 9, sine: 10 } as const;

/** مقطع: [يبدي، المدة، القيمة الجديدة، نوع الحركة] */
export type Seg = readonly [number, number, number, number];

export function ease(k: number, p: number) {
  "worklet";
  const q = 1 - p;
  const back = (s: number) => 1 - q * q * ((s + 1) * q - s);
  switch (k) {
    case 1: return 1 - q * q * q * q;
    case 2: return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    case 3: return p * p * p;
    case 4: return back(1.25);
    case 5: return back(2.4);
    case 6: return back(1.55);
    case 7: return p * p * p * p;
    case 8: return 1 - q * q * q;
    case 9: return p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2;
    case 10: return 0.5 - Math.cos(Math.PI * p) / 2;
    default: return p;
  }
}

/** القيمة بالثانية t: كل مقطع يبدي من وين وصل اللي قبله */
export function track(t: number, start: number, segs: readonly Seg[]): number {
  "worklet";
  let i = segs.length - 1;
  while (i >= 0 && t < segs[i][0]) i--;
  if (i < 0) return start;
  // من أول مقطع لحد المقطع الحالي، كل واحد نحسبه عند بداية اللي بعده
  let v = start;
  let prev = start;
  for (let j = 0; j <= i; j++) {
    const at = j === i ? t : segs[j + 1][0];
    const p = segs[j][1] <= 0 ? 1 : Math.min(1, (at - segs[j][0]) / segs[j][1]);
    v = prev + (segs[j][2] - prev) * ease(segs[j][3], p);
    prev = v;
  }
  return v;
}

/** تقدّم مقطع واحد من 0 إلى 1 */
export function seg(t: number, start: number, dur: number, k: number) {
  "worklet";
  return ease(k, Math.max(0, Math.min(1, (t - start) / dur)));
}
