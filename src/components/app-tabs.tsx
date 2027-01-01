import { Tabs } from "expo-router";
import { Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/use-theme";

const tabs = [
  { name: "index", title: "Home", icon: require("../../assets/controls/index.png") },
  { name: "inventory", title: "Inventory", icon: require("../../assets/controls/inventory.png") },
  { name: "sell", title: "Sell", icon: require("../../assets/controls/sell.png") },
  { name: "sales", title: "Sales", icon: require("../../assets/controls/sales.png") },
  { name: "more", title: "More", icon: require("../../assets/controls/more.png") },
];

const details = [
  "backup",
  "category-form",
  "category-list",
  "customer-form",
  "customer/[customerId]",
  "customers",
  "expense-form",
  "expenses",
  "product-detail",
  "product-form",
  "product-list",
  "purchase-form",
  "purchases",
  "reports",
  "sale/[saleId]",
  "supplier-form",
  "suppliers",
];

export default function AppTabs() {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.brandText,
          tabBarActiveBackgroundColor: colors.brandSurface,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarLabelPosition: "below-icon",
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        }}
      >
        {tabs.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ color }) => (
                <Image source={icon} style={{ width: 22, height: 22, tintColor: color }} />
              ),
            }}
          />
        ))}
        {details.map((name) => (
          <Tabs.Screen key={name} name={name} options={{ href: null }} />
        ))}
      </Tabs>
    </SafeAreaView>
  );
}
