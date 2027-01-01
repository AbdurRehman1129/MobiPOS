/**
 * Auth layout group.
 * Redirects authenticated users to the dashboard; unauthenticated users see login.
 */

import { Slot, useRouter } from "expo-router";
import { useEffect } from "react";

import { useAuth } from "@/hooks/use-auth";

export default function AuthLayout() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  return <Slot />;
}
