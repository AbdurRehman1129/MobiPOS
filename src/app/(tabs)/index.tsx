/**
 * Dashboard — business command center.
 * Real stats from SQLite, summary cards, quick actions,
 * low-stock alerts, and recent transactions. Hide/reveal toggle
 * protects sensitive money amounts.
 */

import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

import {
  AnimatedButton,
  Badge,
  EmptyState,
  PremiumCard,
  SectionHeader,
  StatCard,
  Skeleton,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import {
  getShopSettings,
  listLowStockProducts,
  listSales,
  type Sale,
  type ProductWithCategory,
} from "@/db";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { BorderRadius, Spacing } from "@/theme/tokens";

export default function DashboardScreen() {
  const { user } = useAuth();
  const theme = useTheme();

  const [settings, setSettings] = useState<{ shopName: string } | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<ProductWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideAmounts, setHideAmounts] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        setLoading(true);
        setError("");
        try {
          const [s, ls, shop] = await Promise.all([
            listSales(),
            listLowStockProducts(),
            getShopSettings(),
          ]);
          if (!cancelled) {
            setSales(s);
            setLowStockProducts(ls);
            if (shop) setSettings({ shopName: shop.shopName });
          }
        } catch {
          if (!cancelled) setError("Failed to load dashboard data. Try again.");
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  // --- Derived stats ---
  const totalRevenue = sales.reduce((sum, s) => sum + (s.total ?? 0), 0);
  const totalSalesCount = sales.length;
  const outstandingAmount = sales
    .filter((s) => (s.paymentStatus ?? "paid") !== "paid")
    .reduce((sum, s) => sum + (s.amountDue ?? 0), 0);
  const lowStockCount = lowStockProducts.length;

  const money = (minor: number) => (hideAmounts ? "Rs ••••" : formatMoney(minor));

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  })();

  const today = new Date().toLocaleDateString("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <ThemedView bg="background" flex={1} style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <ThemedText variant="label" color="textSecondary" style={styles.greeting}>
              {greeting}
            </ThemedText>
            <ThemedText variant="heading" color="text" style={styles.shopName}>
              {settings?.shopName ?? "MobiPOS"}
            </ThemedText>
            <ThemedText variant="caption" color="textMuted" style={styles.date}>
              {today}
            </ThemedText>
          </View>
          <TouchableOpacity
            onPress={() => {
              hapticsLight();
              setHideAmounts(!hideAmounts);
            }}
            accessibilityRole="button"
            accessibilityLabel={hideAmounts ? "Show amounts" : "Hide amounts"}
            style={[
              styles.eyeToggle,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ThemedText variant="captionSmall" color="brand" weight="medium" style={styles.eyeLabel}>
              {hideAmounts ? "Show amounts" : "Hide amounts"}
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Stat cards */}
        <View style={styles.statRow}>
          <StatCard
            label="Total Revenue"
            value={money(totalRevenue)}
            variant="brand"
            icon="cash"
            animateValue={!hideAmounts}
          />
          <StatCard
            label="Total Sales"
            value={totalSalesCount}
            variant="success"
            icon="check"
            animateValue={!loading}
          />
          <StatCard
            label="Low Stock Alerts"
            value={lowStockCount}
            variant={lowStockCount > 0 ? "warning" : "success"}
            icon="warning"
            animateValue={!loading}
          />
          <StatCard
            label="Outstanding"
            value={money(outstandingAmount)}
            variant={outstandingAmount > 0 ? "error" : "success"}
            animateValue={!hideAmounts}
          />
        </View>

        {error && (
          <PremiumCard bordered padding="md" style={styles.errorCard}>
            <ThemedText variant="caption" color="error" style={styles.errorText}>
              {error}
            </ThemedText>
          </PremiumCard>
        )}

        <SectionHeader title="Quick actions" style={styles.section} />
        <View style={styles.actionRow}>
          <AnimatedButton style={styles.actionButton} onPress={() => router.push("/(tabs)/sell")}>
            New sale
          </AnimatedButton>
          <AnimatedButton
            variant="outline"
            style={styles.actionButton}
            onPress={() => router.push("/(tabs)/inventory")}
          >
            Inventory
          </AnimatedButton>
          {user?.role === "admin" && (
            <AnimatedButton
              variant="outline"
              style={styles.actionButton}
              onPress={() => router.push("/(tabs)/product-form")}
            >
              Add product
            </AnimatedButton>
          )}
          <AnimatedButton
            variant="outline"
            style={styles.actionButton}
            onPress={() => router.push("/(tabs)/sales")}
          >
            Sales history
          </AnimatedButton>
        </View>

        {/* Low stock alerts */}
        <SectionHeader
          style={styles.section}
          title="Low stock"
          actionLabel="Inventory"
          onActionPress={() => router.push("/(tabs)/inventory")}
          subtitle={
            lowStockCount === 0
              ? "All products are well stocked."
              : `${lowStockCount} product(s) need restocking.`
          }
        />
        {loading ? (
          <View style={styles.skeletonSection}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} width={160} height={100} borderRadius={BorderRadius.lg} />
            ))}
          </View>
        ) : lowStockProducts.length === 0 ? (
          <EmptyState
            icon="check"
            title="No low stock alerts"
            subtitle="Every product is above its minimum threshold."
          />
        ) : (
          <View style={styles.listContent}>
            {lowStockProducts.slice(0, 5).map((item) => (
              <PremiumCard key={item.id} bordered padding="md" style={styles.listItem}>
                <View style={styles.listItemRow}>
                  <View style={{ flex: 1 }}>
                    <ThemedText variant="body" weight="semibold" style={styles.listItemName}>
                      {item.name}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.listItemMeta}>
                      {item.sku ?? "No SKU"} • {item.stockQuantity} left
                    </ThemedText>
                  </View>
                  <Badge variant="warning" style={styles.badge}>
                    Restock
                  </Badge>
                </View>
              </PremiumCard>
            ))}
          </View>
        )}

        {/* Recent transactions */}
        <SectionHeader
          style={styles.section}
          title="Recent transactions"
          subtitle={sales.length === 0 ? "No sales yet." : `Last ${Math.min(sales.length, 5)} sale(s).`}
          actionLabel="View all"
          onActionPress={() => router.push("/(tabs)/sales")}
        />
        {loading ? (
          <View style={styles.skeletonSection}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} width="100%" height={64} borderRadius={BorderRadius.md} />
            ))}
          </View>
        ) : sales.length === 0 ? (
          <EmptyState
            icon="info"
            title="No transactions yet"
            subtitle="Your first sale will appear here."
          />
        ) : (
          <View style={styles.listContent}>
            {sales.slice(0, 5).map((item) => (
              <PremiumCard key={item.id} bordered padding="md" style={styles.listItem}>
                <View style={styles.listItemRow}>
                  <View style={{ flex: 1 }}>
                    <ThemedText variant="body" weight="semibold" style={styles.listItemName}>
                      {item.invoiceNumber}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.listItemMeta}>
                      {new Date(item.createdAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </ThemedText>
                  </View>
                  <ThemedText variant="body" weight="bold" style={[styles.listItemAmount, { color: theme.colors.brand }]}>
                    {money(item.total ?? 0)}
                  </ThemedText>
                </View>
              </PremiumCard>
            ))}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  greeting: {
    marginBottom: Spacing.xs,
  },
  shopName: {
    marginBottom: Spacing.xs,
  },
  date: {},
  eyeToggle: {
    marginLeft: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.xxl,
    borderWidth: 1,
  },
  eyeLabel: {
    textAlign: "center",
  },
  section: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  statRow: {
    flexWrap: "wrap",
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  errorCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    alignSelf: "center",
    width: "auto",
  },
  errorText: {
    textAlign: "center",
  },
  actionRow: {
    flexWrap: "wrap",
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  actionButton: {
    flexBasis: "46%",
    flexGrow: 1,
    paddingHorizontal: Spacing.sm,
    minHeight: 48,
  },
  skeletonSection: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  listItem: {
    marginBottom: Spacing.sm,
    width: "100%",
  },
  listItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  listItemName: {
    marginBottom: Spacing.xs,
  },
  listItemMeta: {},
  listItemAmount: {},
  badge: {
    marginLeft: Spacing.sm,
  },
  bottomSpacer: { height: Spacing.xl },
});
