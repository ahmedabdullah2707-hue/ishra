/** ماسح QR بالكاميرا الخلفية، مع إطار متحرك يقفل على الرمز لما يلقاه (نفس Scanner بالموقع) */
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { T } from "./T";
import { Alert, Btn } from "./ui";
import { useTheme } from "@/theme/theme";
import "@/lib/scan-engine";

export function Scanner({ onScan }: { onScan: (text: string) => void }) {
  const { c } = useTheme();
  const [perm, ask] = useCameraPermissions();
  const done = useRef(false);
  const [locked, setLocked] = useState(false);
  const [box, setBox] = useState(0);

  useEffect(() => {
    if (perm && !perm.granted && perm.canAskAgain) ask();
  }, [perm, ask]);

  const pulse = useSharedValue(1);
  const laser = useSharedValue(0.08);
  const hint = useSharedValue(0.7);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.03, { duration: 1200 }), withTiming(1, { duration: 1200 })), -1);
    laser.value = withRepeat(withSequence(withTiming(0.92, { duration: 1300, easing: Easing.inOut(Easing.ease) }), withTiming(0.08, { duration: 1300, easing: Easing.inOut(Easing.ease) })), -1);
    hint.value = withRepeat(withSequence(withTiming(1, { duration: 1000 }), withTiming(0.7, { duration: 1000 })), -1);
  }, [pulse, laser, hint]);
  useEffect(() => {
    if (locked) pulse.value = withSpring(0.82, { stiffness: 500, damping: 18 });
  }, [locked, pulse]);
  const boxSt = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const laserSt = useAnimatedStyle(() => ({ top: `${laser.value * 100}%` }));
  const hintSt = useAnimatedStyle(() => ({ opacity: hint.value }));

  const denied = perm && !perm.granted && !perm.canAskAgain;
  const corner = locked ? "#ffffff" : "#e5b873";

  return (
    <View style={{ gap: 12 }}>
      <View
        onLayout={(e) => setBox(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height) * 0.62)}
        style={{ borderRadius: 26, overflow: "hidden", backgroundColor: "#0c1a14", minHeight: 300, aspectRatio: Platform.OS === "web" ? undefined : 1 }}
      >
        {perm?.granted && (
          <CameraView
            style={{ position: "absolute", inset: 0 } as ViewStyle}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={(r) => {
              if (done.current) return;
              done.current = true;
              setLocked(true);
              if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setTimeout(() => onScan(r.data), 380);
            }}
          />
        )}
        <View pointerEvents="none" style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", zIndex: 3 } as ViewStyle}>
          {box > 0 && (
            <Animated.View style={[{ width: box, height: box, direction: "ltr" } as ViewStyle, boxSt]}>
              <View style={{ position: "absolute", top: 0, left: 0, width: 34, height: 34, borderColor: corner, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 }} />
              <View style={{ position: "absolute", top: 0, right: 0, width: 34, height: 34, borderColor: corner, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 }} />
              <View style={{ position: "absolute", bottom: 0, left: 0, width: 34, height: 34, borderColor: corner, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 }} />
              <View style={{ position: "absolute", bottom: 0, right: 0, width: 34, height: 34, borderColor: corner, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 }} />
              {!locked && (
                <Animated.View style={[{
                  position: "absolute", left: "8%", right: "8%", height: 2,
                  backgroundImage: `linear-gradient(90deg, transparent, ${c.gold2}, transparent)`, boxShadow: `0px 0px 14px ${c.gold2}`,
                } as ViewStyle, laserSt]} />
              )}
            </Animated.View>
          )}
          <Animated.View style={[{ position: "absolute", bottom: 16, backgroundColor: "rgba(0,0,0,.4)", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 }, hintSt]}>
            <T size={13} w={600} color="#fff" lh={1.5}>{locked ? "تم المسح ✓" : "وجّه الكاميرا على رمز الزبون"}</T>
          </Animated.View>
        </View>
      </View>
      {denied && (
        <>
          <Alert>ما كدرنا نفتح الكاميرا. اسمح باستخدام الكاميرا من الإعدادات، أو استخدم رقم الهاتف.</Alert>
        </>
      )}
      {perm && !perm.granted && perm.canAskAgain && <Btn kind="secondary" sm onPress={ask}>السماح بالكاميرا</Btn>}
    </View>
  );
}
