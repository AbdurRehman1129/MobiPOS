import { ScrollView } from "react-native";
/**
 * Reports screen — financial dashboard.
 * Shows sales, purchases, expenses, profit, and low-stock summary.
 */

import { StyleSheet, View } from "react-native";

import {
  AnimatedButton,
  PremiumCard,
  SectionHeader,
  StatCard,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { formatMoney } from "@/types";
import { useRouter } from "expo-router";
import { listSales, listPurchases, listExpenses, listLowStockProducts, totalExpenses } from "@/db";
import { useEffect, useState } from "react";
import { Spacing } from "@/theme/tokens";

export default function ReportsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    totalSales: number;
    totalPurchases: number;
    totalExpenses: number;
    grossProfit: number;
    netProfit: number;
    lowStockCount: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [sales, purchases, , lowStock] = await Promise.all([
          listSales(),
          listPurchases(),
          listExpenses(),
          listLowStockProducts(),
        ]);

        const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
        const totalPurchases = purchases.reduce((sum, p) => sum + p.total, 0);

        // COGS from purchase items (stock movements of type 'purchase')
        // For simplicity: use purchase totals as COGS proxy
        const cogs = totalPurchases;
        const grossProfit = totalSales - cogs;

        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const recentExpenses = await totalExpenses(thirtyDaysAgo, new Date().toISOString().slice(0, 10));

        const netProfit = grossProfit - recentExpenses;

        if (!cancelled) {
          setStats({
            totalSales,
            totalPurchases,
            totalExpenses: recentExpenses,
            grossProfit,
            netProfit,
            lowStockCount: lowStock.length,
          });
        }
      } catch {
        // handled by error state in future iteration
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading || !stats) {
    return (
      <ThemedView style={styles.container} flex={1} bg="background">
        <SectionHeader title="Reports" style={styles.header} />
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading reports…
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader title="Reports" subtitle="Financial summary" style={styles.header} />

        {/* Top stat cards */}
        <View style={styles.statsRow}>
          <StatCard label="Total Sales" value={formatMoney(stats.totalSales)} variant="brand" icon="cash" />
          <StatCard label="Total Purchases" value={formatMoney(stats.totalPurchases)} variant="info" />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            label="Gross Profit"
            value={formatMoney(stats.grossProfit)}
            variant={stats.grossProfit >= 0 ? "success" : "error"}
          />
          <StatCard
            label="Expenses (30d)"
            value={formatMoney(stats.totalExpenses)}
            variant="warning"
            icon="minus"
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            label="Net Profit"
            value={formatMoney(stats.netProfit)}
            variant={stats.netProfit >= 0 ? "success" : "error"}
          />
          <StatCard
            label="Low Stock Items"
            value={String(stats.lowStockCount)}
            variant={stats.lowStockCount > 0 ? "warning" : "success"}
            icon="warning"
          />
        </View>

        {/* Quick actions */}
        <PremiumCard bordered padding="md" style={styles.card}>
          <SectionHeader title="Actions" style={styles.sectionHeader} />
          <View style={styles.actionRow}>
            <AnimatedButton variant="primary" size="lg" onPress={() => router.push("/sales")} haptic>
              View Sales
            </AnimatedButton>
          </View>
        </PremiumCard>

        <View style={styles.spacer} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  card: { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  sectionHeader: { marginBottom: Spacing.sm },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
  emptyText: { textAlign: "center" },
  spacer: { height: Spacing.xl },
});
