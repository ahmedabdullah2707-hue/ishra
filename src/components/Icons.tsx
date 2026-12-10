/* مولّد تلقائياً من web/src/components/ui/Icons.tsx (tools/port_icons.py) — نفس الرسومات بالضبط */
import { useEffect } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useTheme } from "@/theme/theme";

type P = { active?: boolean; size?: number; color?: string; strokeWidth?: number };

/** حركة الأيقونة لما تصير فعّالة: نطة صغيرة للأعلى وميلان (مثل motion.g بالموقع) */
function Wiggle({ active, kind, children }: { active?: boolean; kind: "bounce" | "none"; children: React.ReactNode }) {
  const y = useSharedValue(0);
  const r = useSharedValue(0);
  useEffect(() => {
    if (!active || kind === "none") return;
    y.value = withSequence(withTiming(-2.5, { duration: 220 }), withTiming(0, { duration: 300 }));
    r.value = withSequence(withTiming(-8, { duration: 150 }), withTiming(6, { duration: 180 }), withTiming(0, { duration: 220 }));
  }, [active, kind, y, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** سهم للأمام (باتجاه القراءة العربية لليسار)، back = للخلف */
export function ArrowIcon({ size = 24, color, back, strokeWidth = 1.8 }: P & { back?: boolean }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? c.ink} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d={back ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
    </Svg>
  );
}

/** الجرس: يرن لما يكون عنده جديد */
export function BellIcon({ size = 24, color, ring, strokeWidth = 1.8 }: P & { ring?: boolean }) {
  const { c } = useTheme();
  const r = useSharedValue(0);
  useEffect(() => {
    if (!ring) return;
    let t: ReturnType<typeof setInterval>;
    const swing = () => { r.value = withSequence(withTiming(16, { duration: 150 }), withTiming(-14, { duration: 150 }), withTiming(10, { duration: 150 }), withTiming(-6, { duration: 150 }), withTiming(0, { duration: 200 })); };
    swing();
    t = setInterval(swing, 4100);
    return () => clearInterval(t);
  }, [ring, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -size * 0.4 }, { rotate: `${r.value}deg` }, { translateY: size * 0.4 }] }));
  return (
    <Animated.View style={st}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? c.ink} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15z" />
        <Path d="M10 20.5a2 2 0 0 0 4 0" />
      </Svg>
    </Animated.View>
  );
}

/** شعار التطبيق: ختم ذهبي وتحته أثر الختمة */
export function BrandMark({ size = 20, color }: { size?: number; color?: string }) {
  const { c } = useTheme();
  const col = color ?? c.gold2;
  return (
    <Svg width={size} height={size} viewBox="4.5 2.5 15 18">
      <Circle cx={12} cy={5.8} r={2.9} fill={col} />
      <Path d="M10.5 8.2h3l.9 4.4H9.6z" fill={col} />
      <Rect x={5.6} y={12.3} width={12.8} height={4.3} rx={1.4} fill={col} />
      <Rect x={6.8} y={18.3} width={10.4} height={1.5} rx={0.75} fill={col} opacity={0.6} />
      <Path d="M10.6 4.9c.3-.7.8-1.1 1.5-1.2" fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" />
    </Svg>
  );
}

export function WalletIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="bounce">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 7.5V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1.5" />
      <Path d="M3.5 10a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
      <Path d="M15.5 14h2" />
      </Svg>
    </Wiggle>
  );
}

export function StoreIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="bounce">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 9.5 5.5 4h13L20 9.5" />
      <Path d="M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5h1c1.4 0 2.5-1.1 2.5-2.5 0 1.4 1.1 2.5 2.5 2.5S20 10.9 20 9.5" />
      <Path d="M5.5 12v8h13v-8" />
      <Path d="M10 20v-4.5h4V20" />
      </Svg>
    </Wiggle>
  );
}

export function GiftIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="bounce">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3.5 8.5h17v3.5h-17z" />
      <Path d="M12 8.5C10.5 5 7 4.5 7 6.5s3 2 5 2c2 0 5 0 5-2s-3.5-1.5-5 2" />
      <Path d="M5 12v8h14v-8" />
      <Path d="M12 8.5V20" />
      </Svg>
    </Wiggle>
  );
}

export function UserIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="bounce">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={8} r={3.8} />
      <Path d="M4.5 20.5c1.3-3.8 4.2-5.6 7.5-5.6s6.2 1.8 7.5 5.6" />
      </Svg>
    </Wiggle>
  );
}

export function QrIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 4h6v6H4z" />
      <Path d="M14 4h6v6h-6z" />
      <Path d="M4 14h6v6H4z" />
      <Path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v1.5M14 20h1" />
      </Svg>
    </Wiggle>
  );
}

export function SearchIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={11} cy={11} r={6.5} />
      <Path d="m16 16 4 4" />
      </Svg>
    </Wiggle>
  );
}

export function SlidersIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 6h14M5 12h14M5 18h14" />
      <Circle cx={9} cy={6} r={1.8} fill={paper} />
      <Circle cx={15} cy={12} r={1.8} fill={paper} />
      <Circle cx={8} cy={18} r={1.8} fill={paper} />
      </Svg>
    </Wiggle>
  );
}

export function PlusIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 5v14M5 12h14" />
      </Svg>
    </Wiggle>
  );
}

export function CheckIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.4} />
      </Svg>
    </Wiggle>
  );
}

export function StampIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 4.5h6l-1 6h-4z" />
      <Path d="M5 14.5c0-2 1.5-4 3.5-4h7c2 0 3.5 2 3.5 4V16H5z" />
      <Path d="M5 19.5h14" />
      </Svg>
    </Wiggle>
  );
}

export function StarIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3.8l2.4 5 5.4.6-4 3.7 1.1 5.3L12 15.7l-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" />
      </Svg>
    </Wiggle>
  );
}

export function SparkleIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
      </Svg>
    </Wiggle>
  );
}

export function LogoutIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" />
      <Path d="M10 8l-4 4 4 4M6 12h9" />
      </Svg>
    </Wiggle>
  );
}

export function EditIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <Path d="M13.5 6.5l4 4" />
      </Svg>
    </Wiggle>
  );
}

export function PhoneIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={7} y={3} width={10} height={18} rx={2.5} />
      <Path d="M11 17.5h2" />
      </Svg>
    </Wiggle>
  );
}

export function ClockIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={8} />
      <Path d="M12 8v4l2.5 2" />
      </Svg>
    </Wiggle>
  );
}

export function ShieldIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3.5l7 3v5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5v-5z" />
      <Path d="M9 12l2 2 4-4" />
      </Svg>
    </Wiggle>
  );
}

export function ChevronIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14.5 6l-6 6 6 6" />
      </Svg>
    </Wiggle>
  );
}

export function GridIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={4} y={4} width={7} height={7} rx={2} />
      <Rect x={13} y={4} width={7} height={7} rx={2} />
      <Rect x={4} y={13} width={7} height={7} rx={2} />
      <Rect x={13} y={13} width={7} height={7} rx={2} />
      </Svg>
    </Wiggle>
  );
}

export function LayersIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 4l8 4-8 4-8-4z" />
      <Path d="M4 12l8 4 8-4M4 16l8 4 8-4" />
      </Svg>
    </Wiggle>
  );
}

export function ChartIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 20h16" />
      <Path d="M7 16v-4M12 16V7M17 16v-6" />
      </Svg>
    </Wiggle>
  );
}

export function UsersIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={9} cy={8.5} r={3.2} />
      <Path d="M3.5 19c1-3.2 3.1-4.8 5.5-4.8s4.5 1.6 5.5 4.8" />
      <Path d="M15.5 5.5a3 3 0 0 1 0 6M17.5 14.5c1.4.6 2.4 2 3 4.5" />
      </Svg>
    </Wiggle>
  );
}

export function MegaphoneIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 10v4h3l8 4.5V5.5L7 10z" />
      <Path d="M18 9.5a3.5 3.5 0 0 1 0 5M7 14l1.5 5h2.5L10 15" />
      </Svg>
    </Wiggle>
  );
}

export function SettingsIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={3} />
      <Path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
      </Svg>
    </Wiggle>
  );
}

export function PrintIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7 9V4h10v5M7 17H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2" />
      <Path d="M7 14h10v6H7z" />
      </Svg>
    </Wiggle>
  );
}

export function CameraIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <Circle cx={12} cy={13} r={3.5} />
      </Svg>
    </Wiggle>
  );
}

export function WifiOffIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 4l16 16M8.5 16a5 5 0 0 1 5.5-1M5 12.5a10 10 0 0 1 4-2.3M15.5 10.5a10 10 0 0 1 3.5 2M2 9a15 15 0 0 1 4.5-2.8M11 5.6A15 15 0 0 1 22 9" />
      <Circle cx={12} cy={19} r={0.8} fill={color} />
      </Svg>
    </Wiggle>
  );
}

export function RepeatIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17 2.5l3 3-3 3" />
      <Path d="M4 11.5v-1a5 5 0 0 1 5-5h11" />
      <Path d="M7 21.5l-3-3 3-3" />
      <Path d="M20 12.5v1a5 5 0 0 1-5 5H4" />
      </Svg>
    </Wiggle>
  );
}

export function PaletteIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" />
      <Circle cx={7.5} cy={11} r={1} />
      <Circle cx={10} cy={7} r={1} />
      <Circle cx={14.5} cy={7} r={1} />
      </Svg>
    </Wiggle>
  );
}

export function CardsIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={8} width={14} height={12} rx={2.5} />
      <Path d="M7 5.5h10.5A2.5 2.5 0 0 1 20 8v8.5" />
      <Path d="M6.5 16h4" />
      </Svg>
    </Wiggle>
  );
}

export function BulbIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 18h6" />
      <Path d="M10 21h4" />
      <Path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
      </Svg>
    </Wiggle>
  );
}

export function ImageIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={4.5} width={18} height={15} rx={2.5} />
      <Circle cx={9} cy={10} r={1.6} />
      <Path d="M21 16l-5-5-8 8.5" />
      </Svg>
    </Wiggle>
  );
}

export function AlertIcon({ active, size = 24, color, strokeWidth = 1.8 }: P) {
  const { c } = useTheme();
  const paper = c.paper;
  color = color ?? c.ink;
  return (
    <Wiggle active={active} kind="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10.3 4.2L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <Path d="M12 9.5v4.5" />
      <Path d="M12 17.2v.1" />
      </Svg>
    </Wiggle>
  );
}
