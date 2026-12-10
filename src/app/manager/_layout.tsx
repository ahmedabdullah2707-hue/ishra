import { router, Tabs } from "expo-router";
import { DASH_TABS, DashDock } from "@/components/DashDock";
import { MerchantProvider } from "@/components/DashShell";

/** لوحة التاجر: ٥ أقسام بشريط تحتاني ثابت */
export default function ManagerLayout() {
  return (
    <MerchantProvider>
      <Tabs
        screenOptions={{ headerShown: false, animation: "fade", sceneStyle: { backgroundColor: "transparent" } }}
        tabBar={(p) => (
          <DashDock
            idx={p.state.index}
            onPick={(i) => {
              const r = p.state.routes[i];
              // ضغط القسم وهو مفتوح على صفحة فرعية: يرجع لأوله
              if (i === p.state.index && (r.name === "messages" || r.name === "more")) router.navigate(`/manager/${r.name}` as never);
              else p.navigateToTab(r.key);
            }}
          />
        )}
      >
        {DASH_TABS.map((t) => <Tabs.Screen key={t.key} name={t.key} />)}
      </Tabs>
    </MerchantProvider>
  );
}
