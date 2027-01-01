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
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/types";
import { listRecentStockMovements, type StockMovementWithProduct } from "@/db";
import { useInventoryStore } from "@/stores/inventory";

export default function Inventory() {
  const theme = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const isAdmin = user?.role === "admin";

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

  const totalStockValue = products.reduce(
    (sum, p) => sum + p.stockQuantity * (p.sellingPrice || 0),
    0
  );

  const lowStockCount = products.filter(
    (p) => p.stockQuantity > 0 && p.isLowStock
  ).length;
  const outOfStockCount = products.filter((p) => p.isOutOfStock).length;
  const attention = products.filter((p) => p.isLowStock || p.isOutOfStock);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <ThemedView style={styles.header} px={20} py={20}>
          <ThemedText variant="heading" weight="bold" color="text" style={styles.title}>
            Inventory
          </ThemedText>
          <ThemedText
            variant="caption"
            color="textSecondary"
            style={styles.subtitle}
          >
            Track stock, categories, and product movement
          </ThemedText>
        </ThemedView>

        {/* Stat cards */}
        <ThemedView style={styles.stats} px={20}>
          <StatCard
            label="Total products"
            value={products.length}
            variant="brand"
            icon="📦"
          />
          <StatCard
            label="Low stock"
            value={lowStockCount}
            variant={lowStockCount > 0 ? "warning" : "success"}
            icon="⚠️"
          />
          <StatCard
            label="Out of stock"
            value={outOfStockCount}
            variant={outOfStockCount > 0 ? "error" : "success"}
            icon="📭"
          />
          <StatCard
            label="Stock value"
            value={totalStockValue}
            prefix="Rs "
            variant="brand"
            icon="💰"
          />
        </ThemedView>

        {/* Quick actions */}
        <ThemedView style={styles.section} px={20} mb={12}>
          <SectionHeader
            title="Quick actions"
            subtitle="Speed up your daily workflow"
          />
          <ThemedView style={styles.actionsGrid} mt={8}>
            <QuickAction
              label="Categories"
              icon="📦"
              onPress={() => router.push("/(tabs)/category-list")}
            />
            <QuickAction
              label="Products"
              icon="📱"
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
        <ThemedView style={styles.section} px={20} mb={12}>
          <SectionHeader
            title="Needs attention"
            subtitle={attention.length === 0 ? "All products are well stocked." : `${attention.length} product(s) need restocking.`}
          />
          {attention.length === 0 ? (
            <EmptyState
              icon="✅"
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
                <Pressable onPress={() => {}}>
                  <PremiumCard
                    bordered
                    padding="md"
                    style={styles.attentionCard}
                  >
                    <ThemedView style={styles.attentionRow}>
                      <ThemedView style={styles.attentionInfo}>
                        <ThemedText
                          variant="body"
                          weight="semibold"
                          color="text"
                          style={styles.attentionName}
                          numberOfLines={1}
                        >
                          {item.name}
                        </ThemedText>
                        <ThemedText
                          variant="caption"
                          color="textSecondary"
                          style={styles.attentionMeta}
                        >
                          {item.categoryName || "Uncategorized"}
                        </ThemedText>
                      </ThemedView>
                      <ThemedView style={styles.attentionStock}>
                        <ThemedText
                          variant="body"
                          weight="bold"
                          color="text"
                          style={styles.attentionCount}
                        >
                          {item.stockQuantity}
                        </ThemedText>
                        <ThemedText
                          variant="caption"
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
        <ThemedView style={styles.section} px={20} mb={40}>
          <SectionHeader
            title="Recent movements"
            subtitle={movements.length === 0 ? "No recent stock movements." : `Last ${movements.length} movement(s).`}
          />
          {loadingMovements ? (
            <View style={styles.skeletonSection}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width="100%" height={56} borderRadius={10} />
              ))}
            </View>
          ) : movements.length === 0 ? (
            <EmptyState
              icon="📭"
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
                <View style={styles.movementRow}>
                  <ThemedText
                    variant="body"
                    color="text"
                    style={styles.movementProduct}
                  >
                    {item.productName || "Unknown product"}
                  </ThemedText>
                  <ThemedView style={styles.movementMeta}>
                    <Badge
                      variant={item.type === "sale" ? "brand" : "default"}
                      style={styles.badge}
                    >
                      {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                    </Badge>
                    <ThemedText
                      variant="caption"
                      color="textSecondary"
                      style={styles.movementQty}
                    >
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
  scrollContent: { paddingBottom: 20 },
  header: {},
  title: {
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: { marginTop: 4 },
  stats: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  section: { marginBottom: 4 },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 8,
  },
  attentionList: { paddingBottom: 8 },
  movementsList: { paddingBottom: 8 },
  attentionCard: { marginBottom: 8 },
  attentionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  attentionInfo: { flex: 1 },
  attentionName: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  attentionMeta: {},
  attentionStock: { alignItems: "flex-end" },
  attentionCount: {
    fontSize: 16,
    fontWeight: "700",
  },
  attentionLabel: { textTransform: "uppercase", fontSize: 10 },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
  },
  skeletonSection: {
    gap: 10,
    marginBottom: 20,
  },
  movementRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  movementProduct: { flex: 1, fontSize: 14 },
  movementMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  movementQty: {},
  badge: { marginLeft: 8 },
  quickAction: {
    flex: 1,
    minWidth: 100,
    alignItems: "center",
    paddingVertical: 14,
  },
  quickActionIcon: { marginBottom: 6 },
  quickActionLabel: { textAlign: "center", fontSize: 12 },
  quickActionLabelDisabled: { color: "#94A3B8" },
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
        style={[
          styles.quickActionLabel,
          disabled && styles.quickActionLabelDisabled,
        ]}
      >
        {label}
      </ThemedText>
    </AnimatedButton>
  );
}
