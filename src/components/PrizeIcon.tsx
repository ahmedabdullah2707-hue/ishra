/* منقول من web/src/components/PrizeIcon.tsx — نفس الرسومات */
import Svg, { Circle, Path, Rect } from "react-native-svg";

export const PRIZE_ICONS = [
  { key: "gift", name: "هدية" },
  { key: "coffee", name: "قهوة" },
  { key: "drink", name: "مشروب" },
  { key: "cake", name: "كيك" },
  { key: "donut", name: "دونات" },
  { key: "icecream", name: "آيس كريم" },
  { key: "burger", name: "برگر" },
  { key: "pizza", name: "بيتزا" },
  { key: "sandwich", name: "سندويچ" },
  { key: "percent", name: "خصم" },
  { key: "ticket", name: "قسيمة" },
  { key: "crown", name: "تاج" },
  { key: "star", name: "نجمة" },
  { key: "heart", name: "قلب" },
  { key: "bag", name: "منتج" },
  { key: "scissors", name: "قص" },
] as const;
export type PrizeIconKey = (typeof PRIZE_ICONS)[number]["key"];

const P: Record<PrizeIconKey, React.ReactNode> = {
  gift: (<><Rect x={4} y={9} width={16} height={11} rx={1.5} /><Path d="M3 9h18v-1.5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1zM12 6.5V20M12 6.5C10.5 3.5 7 3.8 7.4 5.6 7.7 6.7 12 6.5 12 6.5zm0 0c1.5-3 5-2.7 4.6-.9-.3 1.1-4.6.9-4.6.9z" /></>),
  coffee: (<><Path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><Path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.6.8.6 1.4 0 2.3M12 3.5c-.6.8.6 1.4 0 2.3" /></>),
  drink: (<><Path d="M6.5 8h11l-1.3 12h-8.4zM6 8h12M13 8l2-5h3" /></>),
  cake: (<><Path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 15c2 1.5 4-1.5 6 0s4-1.5 6 0 2.5.5 4 0M12 11V7.5M12 4.5c.8.7.8 1.9 0 3-.8-1.1-.8-2.3 0-3z" /></>),
  donut: (<><Circle cx={12} cy={12} r={8} /><Circle cx={12} cy={12} r={2.6} /><Path d="M8 7.5l.6.8M15.6 7.2l-.5.9M17 13.5l-.9-.3M7 14.5l.9-.4M11 17.2l.3-.9" /></>),
  icecream: (<><Path d="M8 11l4 10 4-10M7 11a5 5 0 0 1 10 0z" /></>),
  burger: (<><Path d="M4.5 10a7.5 5.5 0 0 1 15 0zM4 13.5h16M5 17h14a1 1 0 0 1-1 2.5H6A1 1 0 0 1 5 17z" /></>),
  pizza: (<><Path d="M12 21L3.5 6.5a15 15 0 0 1 17 0z" /><Circle cx={10} cy={10} r={1} /><Circle cx={14} cy={11.5} r={1} /><Circle cx={12} cy={15} r={1} /></>),
  sandwich: (<><Path d="M3 12l9-6 9 6-9 6zM3 12v2.5l9 6 9-6V12" /></>),
  percent: (<><Path d="M19 5L5 19" /><Circle cx={7} cy={7} r={2.3} /><Circle cx={17} cy={17} r={2.3} /></>),
  ticket: (<><Path d="M3.5 8.5V6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v2a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2a2.5 2.5 0 0 0 0-5zM14 5.5v12" /></>),
  crown: (<><Path d="M4 8l4 4 4-7 4 7 4-4-1.5 10.5h-13z" /></>),
  star: (<><Path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.3L12 15.7l-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" /></>),
  heart: (<><Path d="M12 20.3s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.5-7.5 10.1-7.5 10.1z" /></>),
  bag: (<><Path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8" /></>),
  scissors: (<><Circle cx={6.5} cy={17} r={2.5} /><Circle cx={17.5} cy={17} r={2.5} /><Path d="M8.5 15.5L18 4M15.5 15.5L6 4" /></>),
};

export const defaultPrizeIcon = (kind?: string): PrizeIconKey => (kind === "discount" ? "percent" : kind === "gift" ? "gift" : kind === "other" ? "star" : "coffee");

export function PrizeIcon({ icon, size = 18, color = "#000" }: { icon?: string | null; size?: number; color?: string }) {
  const k = (icon && icon in P ? icon : "gift") as PrizeIconKey;
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {P[k]}
    </Svg>
  );
}
