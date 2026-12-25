import Svg, { Circle, Path } from "react-native-svg";

/** التطبيق لكل المجالات، والاستهداف الأول مطاعم ومقاهي وعيادات: هذني يطلعون بالمقدمة، والباقي بالخلفية */
export type Sector = "food" | "cafe" | "car" | "salon" | "clinic" | "gym" | "gift";

const D: Record<Sector, string> = {
  food: "M7 10V21M4.300 3V7.500A2.700 2.700 0 0 0 9.700 7.500V3M7 3V10M17.500 21V3C15 4 13.800 6.500 13.800 9.500C13.800 12 15 13.200 17.500 13.200",
  cafe: "M4.500 9H16V14A5 5 0 0 1 11 19H9.500A5 5 0 0 1 4.500 14ZM16 10.500H17.500A2.500 2.500 0 0 1 17.500 15.500H15.700M8.300 3C7.600 4 9 4.800 8.300 6M12.200 3C11.500 4 12.900 4.800 12.200 6M4 21.500H16.500",
  car: "M3.500 12.800H20.500V17.300H3.500ZM5 12.800L6.700 8.400A2 2 0 0 1 8.600 7.100H15.400A2 2 0 0 1 17.300 8.400L19 12.800M6.300 17.300V19.300M17.700 17.300V19.300M7 15.050H7.010M17 15.050H17.010M8.500 2.600V4M12 2.600V4M15.500 2.600V4",
  salon: "M8.100 8.100L20 18.500M8.100 15.900L20 5.500",
  clinic: "M12 20.300S4.300 15.700 4.300 10.100A4.300 4.300 0 0 1 12 7.500A4.300 4.300 0 0 1 19.700 10.100C19.700 15.700 12 20.300 12 20.300ZM12 9.800V15.200M9.300 12.500H14.700",
  gym: "M3.500 9.800V14.200M6.700 7V17M17.300 7V17M20.500 9.800V14.200M6.700 12H17.300",
  gift: "M4.500 11.500H19.500V20H4.500ZM3.500 8H20.500V11.500H3.500ZM12 8V20M12 8C10.500 4 6 4 6.800 6.700C7.200 8 10 8 12 8ZM12 8C13.500 4 18 4 17.200 6.700C16.800 8 14 8 12 8Z",
};

export function SectorIcon({ name, size, color, strokeWidth = 2 }: { name: Sector; size: number; color: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={D[name]} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      {name === "salon" && <><Circle cx={6} cy={6.3} r={2.7} stroke={color} strokeWidth={strokeWidth} /><Circle cx={6} cy={17.7} r={2.7} stroke={color} strokeWidth={strokeWidth} /></>}
    </Svg>
  );
}
