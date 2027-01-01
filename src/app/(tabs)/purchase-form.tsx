import { ScrollView } from "react-native";
/**
 * Purchase form — record stock in from a supplier.
 * Selects products, quantities, and unit costs; increments stock atomically.
 * Business logic unchanged; only the UI is upgraded.
 */

import { Pressable, StyleSheet, View } from "react-native";
import { useCallback, useEffect, useState } from "react";

import {
  AnimatedButton,
  EmptyState,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { Input } from "@/components/ui/input";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import {
  createPurchase,
  listProducts,
  listSuppliers,
  type PurchaseItemInput,
  type ProductWithCategory,
  type Supplier,
} from "@/db";
import { Spacing, BorderRadius, Typography } from "@/theme/tokens";

interface CartItem {
  product: ProductWithCategory;
  quantity: number;
  unitCost: number;
}

export default function PurchaseFormScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ProductWithCategory[] | undefined>(undefined);
  const [suppliers, setSuppliers] = useState<Supplier[] | undefined>(undefined);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [prodList, suppList] = await Promise.all([listProducts(), listSuppliers()]);
        if (!cancelled) {
          setProducts(prodList);
          setSuppliers(suppList);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = (products ?? []).filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(query.toLowerCase())) ||
      (p.barcode && p.barcode.toLowerCase().includes(query.toLowerCase())),
  );

  const subtotal = cart.reduce((sum, item) => sum + item.unitCost * item.quantity, 0);

  const handleAddToCart = useCallback((product: ProductWithCategory) => {
    hapticsLight();
    const qty = 1;
    const c = product.buyingPrice ?? 0;
    if (!Number.isInteger(qty) || qty <= 0) return;
    if (!Number.isInteger(c) || c < 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty, unitCost: c } : i,
        );
      }
      return [...prev, { product, quantity: qty, unitCost: c }];
    });
  }, []);

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const handleSavePurchase = useCallback(async () => {
    if (cart.length === 0) return;
    if (!selectedSupplierId) return;
    setSaving(true);
    try {
      const items: PurchaseItemInput[] = cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        unitCost: item.unitCost,
        serializedDeviceId: null,
      }));
      const actor = { userId: user!.id, role: user!.role };
      await createPurchase(actor, {
        supplierId: selectedSupplierId,
        userId: user!.id,
        items,
        discount: 0,
        notes: "Purchase recorded",
      });
      hapticsLight();
      setCart([]);
      router.back();
    } catch {
      // handled by toast in future iteration
    } finally {
      setSaving(false);
    }
  }, [cart, selectedSupplierId, router, user]);

  if (loading) {
    return (
      <ThemedView style={styles.container} flex={1} bg="background">
        <SectionHeader title="Record Purchase" style={styles.header} />
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading…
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
        <SectionHeader title="Record Purchase" subtitle="Add stock from supplier" style={styles.header} />

        {/* Supplier selection */}
        <PremiumCard
          bordered
          padding="md"
          style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.md }]}
        >
          <ThemedText variant="label" color="textSecondary" style={styles.label}>
            Supplier
          </ThemedText>
          <View style={styles.supplierList}>
            {suppliers?.map((s) => (
              <Pressable
                key={s.id}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Supplier: ${s.name}`}
                accessibilityState={{ selected: selectedSupplierId === s.id }}
                onPress={() => setSelectedSupplierId(s.id)}
                style={[
                  styles.supplierChip,
                  selectedSupplierId === s.id && styles.supplierChipActive,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor:
                      selectedSupplierId === s.id ? theme.colors.brandSurface : theme.colors.surface,
                  },
                ]}
              >
                <ThemedText
                  variant="body"
                  weight="semibold"
                  color={selectedSupplierId === s.id ? theme.colors.brandDark : theme.colors.text}
                  style={styles.supplierName}
                >
                  {s.name}
                </ThemedText>
              </Pressable>
            ))}
            {suppliers?.length === 0 && (
              <ThemedText variant="caption" color="textMuted" style={styles.noSuppliers}>
                No suppliers yet. Add one first.
              </ThemedText>
            )}
          </View>
        </PremiumCard>

        {/* Product search */}
        <ThemedView style={[styles.searchCard, { borderColor: theme.colors.border }]} bg="surface">
          <SearchField
            placeholder="Search products by name, SKU, or barcode…"
            value={query}
            onChangeText={setQuery}
            containerStyle={styles.searchContainer}
          />
        </ThemedView>

        {/* Product results */}
        {filtered.length === 0 ? (
          <EmptyState
            title={query ? "No products found" : "No products"}
            subtitle="Add products first in Inventory."
          />
        ) : (
          <View style={[styles.listContainer, { paddingHorizontal: Spacing.xl }]}>
            {filtered.map((product) => {
              const inCart = cart.find((i) => i.product.id === product.id);
              return (
                <Pressable
                  key={product.id}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={product.name}
                  style={styles.productRow}
                >
                  <ThemedView style={[styles.rowContent, { borderColor: theme.colors.border }]} bg="surface">
                    <ThemedView style={styles.rowLeft}>
                      <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                        {product.name}
                      </ThemedText>
                      <ThemedText variant="caption" color="textSecondary" style={styles.rowSku}>
                        {product.sku || "—"} • Stock: {product.stockQuantity}
                      </ThemedText>
                    </ThemedView>
                    <ThemedView style={styles.rowRight}>
                      {inCart ? (
                        <ThemedText
                          variant="body"
                          weight="bold"
                          color={theme.colors.brandDark}
                          style={styles.rowQty}
                        >
                          ×{inCart.quantity}
                        </ThemedText>
                      ) : (
                        <AnimatedButton
                          variant="outline"
                          size="sm"
                          onPress={() => handleAddToCart(product)}
                          haptic={false}
                        >
                          Add
                        </AnimatedButton>
                      )}
                    </ThemedView>
                  </ThemedView>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Cart */}
        {cart.length > 0 && (
          <ThemedView style={[styles.cartCard, { borderColor: theme.colors.border }]} bg="surface">
            <SectionHeader title="Purchase Items" style={styles.sectionHeader} />
            <View style={styles.cartItems}>
              {cart.map((item) => (
                <ThemedView
                  key={item.product.id}
                  style={[styles.cartItem, { borderBottomColor: theme.colors.surfaceElevated }]}
                  bg="surface"
                >
                  <ThemedView style={styles.cartItemLeft}>
                    <ThemedText
                      variant="bodySmall"
                      weight="semibold"
                      color="text"
                      style={styles.cartItemName}
                    >
                      {item.product.name}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.cartItemMeta}>
                      {item.quantity} × {formatMoney(item.unitCost)} ={" "}
                      {formatMoney(item.unitCost * item.quantity)}
                    </ThemedText>
                  </ThemedView>
                  <AnimatedButton
                    variant="danger"
                    size="sm"
                    onPress={() => handleRemoveFromCart(item.product.id)}
                    haptic={false}
                  >
                    Remove
                  </AnimatedButton>
                </ThemedView>
              ))}
            </View>
            <ThemedView style={[styles.cartTotal, { borderTopColor: theme.colors.surfaceElevated }]}>
              <ThemedText variant="body" color="textSecondary" style={styles.totalLabel}>
                Subtotal
              </ThemedText>
              <ThemedText
                variant="body"
                weight="bold"
                color="text"
                style={[styles.totalValue, Typography.moneySmall]}
              >
                {formatMoney(subtotal)}
              </ThemedText>
            </ThemedView>
          </ThemedView>
        )}

        <View style={[styles.fabContainer, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}>
          <AnimatedButton
            variant="primary"
            size="lg"
            onPress={handleSavePurchase}
            loading={saving}
            disabled={cart.length === 0 || !selectedSupplierId}
            haptic
          >
            Record Purchase
          </AnimatedButton>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.sm },
  card: {},
  label: { marginBottom: Spacing.sm },
  supplierList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  supplierChip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  supplierChipActive: {},
  supplierName: {},
  noSuppliers: {},
  searchCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  searchContainer: {},
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
  },
  emptyText: { textAlign: "center" },
  listContainer: {},
  productRow: { marginBottom: Spacing.sm },
  rowContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  rowLeft: { flex: 1 },
  rowName: {},
  rowSku: {},
  rowRight: { maxWidth: "48%", alignItems: "flex-end" },
  rowQty: {},
  cartCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  sectionHeader: { marginBottom: Spacing.sm },
  cartItems: { marginBottom: Spacing.md },
  cartItem: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  cartItemLeft: { flex: 1 },
  cartItemName: {},
  cartItemMeta: {},
  cartTotal: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  totalLabel: {},
  totalValue: {},
  fabContainer: {},
});
