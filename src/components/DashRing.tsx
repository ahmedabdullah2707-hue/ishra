/**
 * إطار منقط مثل ما يرسمه المتصفح. بالموبايل border المنقط شرطاته أطول والفراغ بينها أوسع، ومكان الالتقاء يطلع مكسور.
 * الحساب نفس محرك المتصفح: شرطة 3× العرض وفراغ 2× (وإذا العرض 3 فأكثر: 2× و1×)، والفراغ يتعدل حتى يكمل اللفة بالضبط.
 */
import Svg, { Line, Rect } from "react-native-svg";

type Style = "dashed" | "dotted";
function fit(len: number, bw: number, style: Style, closed: boolean) {
  const dash = style === "dotted" ? bw : bw * (bw >= 3 ? 2 : 3);
  const gap = style === "dotted" ? bw : bw * (bw >= 3 ? 1 : 2);
  if (len <= dash * 2) return [len, 0];
  const available = closed ? len : len + gap;
  const min = Math.floor(available / (dash + gap));
  const slots = (n: number) => (closed ? n : n - 1);
  const g1 = (len - min * dash) / slots(min);
  const g2 = (len - (min + 1) * dash) / slots(min + 1);
  return [dash, g2 <= 0 || Math.abs(g1 - gap) < Math.abs(g2 - gap) ? g1 : g2];
}

/** يغطي العنصر اللي هو بيه. w و h قياسه الكامل، و r نصف قطر زاويته */
export function DashRing({ w, h, r, bw, color, style = "dashed", offset = 0 }: { w: number; h: number; r: number; bw: number; color: string; style?: Style; offset?: number }) {
  const rw = w - bw, rh = h - bw, rr = Math.max(0, Math.min(r - bw / 2, rw / 2, rh / 2));
  const len = 2 * (rw + rh) - 8 * rr + 2 * Math.PI * rr;
  const [dash, gap] = fit(len, bw, style, true);
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: "absolute", top: offset, start: offset }}>
      <Rect x={bw / 2} y={bw / 2} width={rw} height={rh} rx={rr} ry={rr} fill="none" stroke={color} strokeWidth={bw} strokeDasharray={[dash, gap]} />
    </Svg>
  );
}

export function DashLine({ w, bw, color }: { w: number; bw: number; color: string }) {
  const [dash, gap] = fit(w, bw, "dashed", false);
  return (
    <Svg pointerEvents="none" width={w} height={bw}>
      <Line x1={0} y1={bw / 2} x2={w} y2={bw / 2} stroke={color} strokeWidth={bw} strokeDasharray={[dash, gap]} />
    </Svg>
  );
}
