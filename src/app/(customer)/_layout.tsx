import { router, Tabs } from "expo-router";
import { CUSTOMER_TABS, Dock, SHOW_CARD } from "@/components/Dock";
import { useShowCard } from "@/components/ShowCard";
import { openUrl } from "@/lib/nav";
import { useNotificationTaps } from "@/lib/push";
import { useWallet } from "@/lib/wallet-store";
import { TAB_MOTION } from "@/theme/tabs-motion";

/** تطبيق الزبون: الشريط السفلي يبقى ثابت بين التبويبات حتى تنسحب الحبة بسلاسة */
export default function CustomerLayout() {
  useNotificationTaps(openUrl);
  const { show, sheet } = useShowCard();
  const { notif } = useWallet();
  return (
    <>
    <Tabs
      screenOptions={{ headerShown: false, ...TAB_MOTION, sceneStyle: { backgroundColor: "transparent" } }}
      tabBar={(p) => (
        <Dock
          tabs={CUSTOMER_TABS}
          idx={p.state.index}
          center={SHOW_CARD}
          onCenter={show}
          badge={notif}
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
      <Tabs.Screen name="notifications" />
      <Tabs.Screen name="profile" />
    </Tabs>
    {sheet}
    </>
  );
}
