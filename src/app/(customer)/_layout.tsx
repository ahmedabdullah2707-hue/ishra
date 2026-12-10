import { router, Tabs } from "expo-router";
import { CUSTOMER_TABS, Dock } from "@/components/Dock";
import { openUrl } from "@/lib/nav";
import { useNotificationTaps } from "@/lib/push";

/** تطبيق الزبون: الشريط السفلي يبقى ثابت بين التبويبات حتى تنسحب الفتحة بسلاسة */
export default function CustomerLayout() {
  useNotificationTaps(openUrl);
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: "fade", sceneStyle: { backgroundColor: "transparent" } }}
      tabBar={(p) => (
        <Dock
          tabs={CUSTOMER_TABS}
          idx={p.state.index}
          onPick={(i) => {
            const r = p.state.routes[i];
            // ضغط التبويب نفسه وهو مفتوح على هدية: يرجع لقائمة المكافآت
            if (i === p.state.index && r.name === "rewards") router.navigate("/rewards");
            else p.navigateToTab(r.key);
          }}
        />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="rewards" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
