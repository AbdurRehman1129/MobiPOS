import { useStockPrompt } from "@/components/stock-prompt";
/**
 * Product list screen — premium.
 * Search, low-stock / out-of-stock filters, category chips, and product cards
 * linking to the detail screen. All business logic (Zustand store, SQLite
 * queries, stock adjustment, delete) is unchanged; only the UI is upgraded.
 */

import { Alert, FlatList, StyleSheet, View } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";

import {
  AnimatedButton,
  Badge,
  CategoryChip,
  EmptyState,
  ProductCard,
  SearchField,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/types";
import { listProducts, deleteProduct, setStockQuantity, type ProductWithCategory } from "@/db";
import { useInventoryStore } from "@/stores/inventory";
import { BorderRadius, Spacing } from "@/theme/tokens";

export default function ProductList() {
  const { promptStock, stockDialog } = useStockPrompt();
  const { user } = useAuth();
  const router = useRouter();
  const isAdmin = user?.role === "admin";

  const {
    products,
    categories,
    loadProducts,
    loadCategories,
    setShowLowStockOnly,
    setShowOutOfStockOnly,
    showLowStockOnly,
    showOutOfStockOnly,
  } = useInventoryStore();

  const [query, setQuery] = useState("");
  const [categoryFilterId, setCategoryFilterId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCategories();
    loadProducts();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCategories();
      await loadProducts();
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (q) {
        const haystack = [p.name, p.model, p.brand, p.sku, p.barcode, p.categoryName]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (showLowStockOnly && !p.isLowStock) return false;
      if (showOutOfStockOnly && !p.isOutOfStock) return false;
      if (categoryFilterId && p.categoryId !== categoryFilterId) return false;
      return true;
    });
  }, [products, query, showLowStockOnly, showOutOfStockOnly, categoryFilterId]);

  const renderItem = ({ item }: { item: ProductWithCategory }) => {
    const archived = item.isArchived === true;

    return (
      <ProductCard
        product={item}
        onPress={() => router.push(`/(tabs)/product-detail?id=${item.id}`)}
        onAddToCart={undefined}
        showActions={isAdmin && !archived}
      />
    );
  };

  const adjustStock = async (id: string, current: number) => {
    const input = await promptStock("Adjust stock", `Current stock: ${current}`, String(current));
    if (input === null) return;
    const qty = Number(input);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
      Alert.alert("Invalid quantity", "Please enter a non-negative whole number.");
      return;
    }
    try {
      const actor = { userId: user!.id, role: user!.role };
      await setStockQuantity(actor, id, qty);
      await loadProducts();
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update stock");
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert("Delete product", "This cannot be undone. Use stock adjustments instead for corrections.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const actor = { userId: user!.id, role: user!.role };
            await deleteProduct(actor, id);
            await loadProducts();
          } catch (err) {
            Alert.alert("Error", err instanceof Error ? err.message : "Failed to delete product");
          }
        },
      },
    ]);
  };

  const cycleCategory = () => {
    const ids = categories.map((c) => c.id);
    const current = categoryFilterId ? ids.indexOf(categoryFilterId) : -1;
    const next = ids[(current + 1) % ids.length];
    setCategoryFilterId(current === ids.length - 1 ? null : next);
  };

  const categoryLabel = useMemo(() => {
    if (!categoryFilterId) return "All categories";
    return categories.find((c) => c.id === categoryFilterId)?.name || "Category";
  }, [categoryFilterId, categories]);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <FlatList
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        ListHeaderComponent={
          <ThemedView style={{ marginHorizontal: -Spacing.xl }}>
            <ThemedView style={styles.pageHeader} px={Spacing.xl} py={Spacing.xl}>
              <SectionHeader
                title="Products"
                subtitle={`${filtered.length} product${filtered.length !== 1 ? "s" : ""}`}
              />
            </ThemedView>

            <SearchField
              label="Search products"
              placeholder="Name, model, brand, SKU, barcode"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleRefresh}
              style={styles.searchField}
              containerStyle={styles.searchContainer}
            />

            <ThemedView style={styles.chips} px={20}>
              <CategoryChip
                label={`Low stock ${showLowStockOnly ? "✓" : ""}`}
                active={showLowStockOnly}
                onPress={() => setShowLowStockOnly(!showLowStockOnly)}
              />
              <CategoryChip
                label={`Out of stock ${showOutOfStockOnly ? "✓" : ""}`}
                active={showOutOfStockOnly}
                onPress={() => setShowOutOfStockOnly(!showOutOfStockOnly)}
              />
              <CategoryChip label={categoryLabel} active={!!categoryFilterId} onPress={cycleCategory} />
            </ThemedView>
          </ThemedView>
        }
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            title="No products found"
            subtitle={
              query ? "Try adjusting your search or filters." : "Add your first product to get started."
            }
            actionLabel="Add product"
            onActionPress={isAdmin ? () => router.push("/(tabs)/product-form") : undefined}
          />
        }
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />

      {isAdmin && (
        <View style={styles.fabContainer}>
          <AnimatedButton
            variant="primary"
            size="md"
            onPress={() => router.push("/(tabs)/product-form")}
            haptic
            accessibilityLabel="Add product"
            style={styles.fab}
          >
            +
          </AnimatedButton>
        </View>
      )}
      {stockDialog}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageHeader: {},
  searchContainer: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  searchField: {},
  chips: { flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap", marginBottom: Spacing.md },
  listContent: { paddingHorizontal: Spacing.xl, paddingBottom: 100 },
  fabContainer: {
    position: "absolute",
    right: Spacing.xl,
    bottom: Spacing.xxl,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
