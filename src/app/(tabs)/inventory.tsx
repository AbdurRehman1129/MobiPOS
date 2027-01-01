/**
 * Inventory hub screen — premium.
 * Stock stats, quick actions, products needing attention, and recent movements.
 * All business logic (Zustand store, SQLite queries) is unchanged; only the UI is upgraded.
 */

import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";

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
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { listRecentStockMovements, type StockMovementWithProduct } from "@/db";
import { useInventoryStore } from "@/stores/inventory";
import { BorderRadius, Spacing, Typography } from "@/theme/tokens";

export default function Inventory() {
  const { user } = useAuth();
  const router = useRouter();
  const isAdmin = user?.role === "admin";
  const theme = useTheme();

  const { products, loadProducts, loadCategories } = useInventoryStore();

  const [movements, setMovements] = useState<StockMovementWithProduct[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(true);

  const loadRecent = useCallback(async () => {
    try {
      const recent = await listRecentStockMovements(10);
      setMovements(recent);
    } catch {
      setMovements([]);
    } finally {
      setLoadingMovements(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadCategories();
    const timer = setTimeout(() => void loadRecent(), 0);
    return () => clearTimeout(timer);
  }, [loadProducts, loadCategories, loadRecent]);

  const totalStockValue = products.reduce((sum, p) => sum + p.stockQuantity * (p.sellingPrice || 0), 0);

  const lowStockCount = products.filter((p) => p.stockQuantity > 0 && p.isLowStock).length;
  const outOfStockCount = products.filter((p) => p.isOutOfStock).length;
  const attention = products.filter((p) => p.isLowStock || p.isOutOfStock);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
          <ThemedText variant="title" weight="bold" color="text" style={styles.title}>
            Inventory
          </ThemedText>
          <ThemedText variant="captionSmall" color="textSecondary" style={styles.subtitle}>
            Track stock, categories, and product movement
          </ThemedText>
        </ThemedView>

        {/* Stat cards */}
        <ThemedView style={styles.stats} px={Spacing.xl}>
          <StatCard label="Total products" value={products.length} variant="brand" />
          <StatCard
            label="Low stock"
            value={lowStockCount}
            variant={lowStockCount > 0 ? "warning" : "success"}
            icon="warning"
          />
          <StatCard
            label="Out of stock"
            value={outOfStockCount}
            variant={outOfStockCount > 0 ? "error" : "success"}
            icon="cross"
          />
          <StatCard label="Stock value" value={formatMoney(totalStockValue)} variant="brand" icon="cash" />
        </ThemedView>

        {/* Quick actions */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <SectionHeader title="Quick actions" subtitle="Speed up your daily workflow" />
          <ThemedView style={styles.actionsGrid} mt={Spacing.sm}>
            <QuickAction
              label="Categories"
              icon="menu"
              onPress={() => router.push("/(tabs)/category-list")}
            />
            <QuickAction
              label="Products"
              icon="barcode"
              onPress={() => router.push("/(tabs)/product-list")}
            />
            <QuickAction
              label="Add product"
              icon="+"
              onPress={() => router.push("/(tabs)/product-form")}
              disabled={!isAdmin}
            />
          </ThemedView>
        </ThemedView>

        {/* Needs attention */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <SectionHeader
            title="Needs attention"
            subtitle={
              attention.length === 0
                ? "All products are well stocked."
                : `${attention.length} product(s) need restocking.`
            }
          />
          {attention.length === 0 ? (
            <EmptyState
              icon="check"
              title="All stocked up"
              subtitle="No products are running low."
              style={styles.emptyState}
            />
          ) : (
            <FlatList
              data={attention}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.attentionList}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() =>
                    router.push({ pathname: "/(tabs)/product-detail", params: { id: item.id } })
                  }
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.name}`}
                >
                  <PremiumCard bordered padding="md" style={styles.attentionCard}>
                    <ThemedView style={styles.attentionRow}>
                      <ThemedView style={styles.attentionInfo}>
                        <ThemedText
                          variant="bodySmall"
                          weight="semibold"
                          color="text"
                          style={styles.attentionName}
                          numberOfLines={1}
                        >
                          {item.name}
                        </ThemedText>
                        <ThemedText variant="caption" color="textSecondary" style={styles.attentionMeta}>
                          {item.categoryName || "Uncategorized"}
                        </ThemedText>
                      </ThemedView>
                      <ThemedView style={styles.attentionStock}>
                        <ThemedText
                          variant="bodySmall"
                          weight="bold"
                          color="text"
                          style={[styles.attentionCount, Typography.moneySmall]}
                        >
                          {item.stockQuantity}
                        </ThemedText>
                        <ThemedText
                          variant="captionSmall"
                          color={item.isOutOfStock ? "error" : "warning"}
                          style={styles.attentionLabel}
                        >
                          {item.isOutOfStock ? "Out of stock" : "Low stock"}
                        </ThemedText>
                      </ThemedView>
                    </ThemedView>
                  </PremiumCard>
                </Pressable>
              )}
            />
          )}
        </ThemedView>

        {/* Recent movements */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.xl}>
          <SectionHeader
            title="Recent movements"
            subtitle={
              movements.length === 0
                ? "No recent stock movements."
                : `Last ${movements.length} movement(s).`
            }
          />
          {loadingMovements ? (
            <View style={styles.skeletonSection}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width="100%" height={56} borderRadius={BorderRadius.md} />
              ))}
            </View>
          ) : movements.length === 0 ? (
            <EmptyState
              icon="info"
              title="No recent movements"
              subtitle="Stock movements will appear here."
              style={styles.emptyState}
            />
          ) : (
            <FlatList
              data={movements}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.movementsList}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={[styles.movementRow, { borderBottomColor: theme.colors.surfaceElevated }]}>
                  <ThemedText variant="bodySmall" color="text" style={styles.movementProduct}>
                    {item.productName || "Unknown product"}
                  </ThemedText>
                  <ThemedView style={styles.movementMeta}>
                    <Badge variant={item.type === "sale" ? "brand" : "default"} style={styles.badge}>
                      {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                    </Badge>
                    <ThemedText variant="caption" color="textSecondary" style={styles.movementQty}>
                      {item.quantity} ×
                    </ThemedText>
                  </ThemedView>
                </View>
              )}
            />
          )}
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: Spacing.xl },
  header: {},
  title: {},
  subtitle: { marginTop: Spacing.xs },
  stats: { marginBottom: Spacing.xl, flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" },
  section: {},
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  attentionList: { paddingBottom: Spacing.sm },
  movementsList: { paddingBottom: Spacing.sm },
  attentionCard: { marginBottom: Spacing.sm },
  attentionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  attentionInfo: { flex: 1 },
  attentionName: {
    marginBottom: Spacing.xs,
  },
  attentionMeta: {},
  attentionStock: { alignItems: "flex-end" },
  attentionCount: {
    ...Typography.moneySmall,
  },
  attentionLabel: {},
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  skeletonSection: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  movementRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
  },
  movementProduct: { flex: 1 },
  movementMeta: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  movementQty: {},
  badge: { marginLeft: Spacing.sm },
  quickAction: {
    flex: 1,
    minWidth: 82,
    paddingHorizontal: Spacing.xs,
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  quickActionIcon: { marginBottom: Spacing.sm },
  quickActionLabel: { textAlign: "center" },
  quickActionLabelDisabled: { color: "textMuted" },
});

function QuickAction({
  label,
  icon,
  onPress,
  disabled,
}: {
  label: string;
  icon: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <AnimatedButton
      variant="outline"
      size="md"
      onPress={() => {
        onPress();
      }}
      disabled={disabled}
      haptic={false}
      style={styles.quickAction}
    >
      <ThemedView style={styles.quickActionIcon}>
        <ThemedText variant="body">{icon}</ThemedText>
      </ThemedView>
      <ThemedText
        variant="captionSmall"
        weight="medium"
        style={[styles.quickActionLabel, disabled && styles.quickActionLabelDisabled]}
      >
        {label}
      </ThemedText>
    </AnimatedButton>
  );
}
