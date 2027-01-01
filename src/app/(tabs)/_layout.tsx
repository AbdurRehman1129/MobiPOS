/**
 * Tabs layout group.
 * Requires authentication and a configured shop. Redirects to login or
 * shop setup as needed. Renders AppTabs with the route content.
 */

import { useEffect } from "react";
import { useRouter } from "expo-router";

import { getShopSettings } from "@/db";
import { useAuth } from "@/hooks/use-auth";
import AppTabs from "@/components/app-tabs";

export default function TabsLayout() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    (async () => {
      if (!isAuthenticated) {
        router.replace("/login");
        return;
      }
      const settings = await getShopSettings();
      if (!settings || !settings.shopName) {
        router.replace("/shop-setup");
        return;
      }
    })();
  }, [isAuthenticated, router]);

  return <AppTabs />;
}
