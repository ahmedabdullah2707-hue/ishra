import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { getToken, staffRole } from "@/lib/session";

/** البوابة: زبون مسجّل → الرئيسية، موظف → شاشته، غيرهم → الترحيب */
export default function Gate() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      if (await getToken("customer")) return setTo("/(customer)");
      const role = await staffRole();
      if (role === "manager") return setTo("/manager");
      if (role === "cashier") return setTo("/cashier");
      setTo("/welcome");
    })();
  }, []);
  return to ? <Redirect href={to as never} /> : null;
}
