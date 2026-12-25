/** انتقال التبويبات: القديم ينسحب ويختفي بسرعة، والجديد يدخل من جهة تبويبه بالشريط */
import { Easing, type Animated } from "react-native";

const T = 24;
const IN = [-1, -0.4, 0, 0.4, 1];
export const TAB_MOTION = {
  transitionSpec: { animation: "timing" as const, config: { duration: 340, easing: Easing.bezier(0.16, 1, 0.3, 1) } },
  // progress: تبويب بعد المفتوح = 1، وقبله = -1. والتبويب اللي بعده مكانه على اليسار
  sceneStyleInterpolator: ({ current }: { current: { progress: Animated.Value } }) => ({
    sceneStyle: {
      opacity: current.progress.interpolate({ inputRange: IN, outputRange: [0, 0, 1, 0, 0] }),
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [T, 0, -T] }) }],
    },
  }),
};
