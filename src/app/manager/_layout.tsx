import { router, Tabs } from "expo-router";
import { Dock, MANAGER_TABS, STAMP_NOW } from "@/components/Dock";
import { MerchantProvider } from "@/components/DashShell";
import { TAB_MOTION } from "@/theme/tabs-motion";

/** لوحة التاجر: ٤ أقسام و«اختم لزبون» بالنص. صفحة البطاقة تنفتح من الرئيسية أو «المزيد» */
export default function ManagerLayout() {
  return (
    <MerchantProvider>
      <Tabs
        screenOptions={{ headerShown: false, ...TAB_MOTION, sceneStyle: { backgroundColor: "transparent" } }}
        tabBar={(p) => {
          const open = p.state.routes[p.state.index].name;
          const idx = MANAGER_TABS.findIndex((t) => t.key === open);
          return (
            <Dock
              tabs={MANAGER_TABS}
              idx={idx < 0 ? MANAGER_TABS.length - 1 : idx}
              center={STAMP_NOW}
              onCenter={() => router.push("/cashier")}
              onPick={(i) => {
                const r = p.state.routes.find((x) => x.name === MANAGER_TABS[i].key)!;
                // ضغط القسم وهو مفتوح على صفحة فرعية: يرجع لأوله
                if (r.name === open && (r.name === "messages" || r.name === "more")) router.navigate(`/manager/${r.name}` as never);
                else p.navigateToTab(r.key);
              }}
            />
          );
        }}
      >
        {MANAGER_TABS.map((t) => <Tabs.Screen key={t.key} name={t.key} />)}
        <Tabs.Screen name="card" />
      </Tabs>
    </MerchantProvider>
  );
}
