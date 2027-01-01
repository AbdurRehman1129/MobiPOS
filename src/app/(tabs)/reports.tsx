/**
 * Reports screen — financial dashboard.
 * Shows sales, purchases, expenses, profit, and low-stock summary.
 */

import { StyleSheet, View } from "react-native";

import {
  AnimatedButton,
  EmptyState,
  PremiumCard,
  SectionHeader,
  StatCard,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import {
  listSales,
  listPurchases,
  listExpenses,
  listLowStockProducts,
  totalExpenses,
} from "@/db";
import { useEffect, useState } from "react";

export default function ReportsScreen() {
  const theme = useTheme();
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
        const [sales, purchases, expenseList, lowStock] = await Promise.all([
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

        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10);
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
    return () => { cancelled = true; };
  }, []);

  async function handleExportCSV() {
    hapticsLight();
    // CSV export in future iteration
  }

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
      <SectionHeader title="Reports" subtitle="Financial summary" style={styles.header} />

      {/* Top stat cards */}
      <View style={styles.statsRow}>
        <StatCard
          label="Total Sales"
          value={formatMoney(stats.totalSales)}
          variant="brand"
          icon="💰"
        />
        <StatCard
          label="Total Purchases"
          value={formatMoney(stats.totalPurchases)}
          variant="info"
          icon="📦"
        />
      </View>
      <View style={styles.statsRow}>
        <StatCard
          label="Gross Profit"
          value={formatMoney(stats.grossProfit)}
          variant={stats.grossProfit >= 0 ? "success" : "error"}
          icon="📈"
        />
        <StatCard
          label="Expenses (30d)"
          value={formatMoney(stats.totalExpenses)}
          variant="warning"
          icon="💸"
        />
      </View>
      <View style={styles.statsRow}>
        <StatCard
          label="Net Profit"
          value={formatMoney(stats.netProfit)}
          variant={stats.netProfit >= 0 ? "success" : "error"}
          icon="💵"
        />
        <StatCard
          label="Low Stock Items"
          value={String(stats.lowStockCount)}
          variant={stats.lowStockCount > 0 ? "warning" : "success"}
          icon="⚠️"
        />
      </View>

      {/* Quick actions */}
      <PremiumCard bordered padding="md" style={styles.card}>
        <SectionHeader title="Actions" style={styles.sectionHeader} />
        <View style={styles.actionRow}>
          <AnimatedButton variant="outline" size="lg" onPress={handleExportCSV} haptic={false}>
            Export CSV
          </AnimatedButton>
          <AnimatedButton variant="primary" size="lg" onPress={() => router.push("/sales")} haptic>
            View Sales
          </AnimatedButton>
        </View>
      </PremiumCard>

      <View style={styles.spacer} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 16 },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  card: { marginHorizontal: 20, marginBottom: 16 },
  sectionHeader: { marginBottom: 10 },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
  spacer: { height: 20 },
});
