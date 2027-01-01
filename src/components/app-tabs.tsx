/**
 * Bottom tab navigation for MobiPOS.
 * Tabs: Home, Inventory, Sell, Sales, More.
 *
 * Icons are plain text labels, not SVG/lucide React elements, because
 * react-native-svg native modules are not linked in the existing development
 * APK. Using SVG data URIs as tab icon sources can trigger RNSVGPath native
 * view creation which crashes on this APK. Icons can be reintroduced once
 * react-native-svg is properly linked via an EAS cloud build (Phase 2+).
 */

import { NativeTabs } from "expo-router/native-tabs";

import { useTheme } from "@/hooks/use-theme";

const TABS: Array<{
  name: string;
  label: string;
}> = [
  { name: "index", label: "Home" },
  { name: "inventory", label: "Inventory" },
  { name: "sell", label: "Sell" },
  { name: "sales", label: "Sales" },
  { name: "more", label: "More" },
];

export default function AppTabs() {
  const theme = useTheme();

  return (
    <NativeTabs
      backgroundColor={theme.colors.surface}
      indicatorColor={theme.colors.brand}
      labelStyle={{ selected: { color: theme.colors.brand } }}
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
