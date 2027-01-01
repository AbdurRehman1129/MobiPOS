/**
 * Purchase form — record stock in from a supplier.
 * Selects products, quantities, and unit costs; increments stock atomically.
 */

import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AnimatedButton,
  Badge,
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
import { useCallback, useEffect, useState } from "react";
import {
  createPurchase,
  listProducts,
  listSuppliers,
  type PurchaseItemInput,
  type ProductWithCategory,
  type Supplier,
} from "@/db";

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
    return () => { cancelled = true; };
  }, []);

  const filtered = (products ?? []).filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    (p.sku && p.sku.toLowerCase().includes(query.toLowerCase())) ||
    (p.barcode && p.barcode.toLowerCase().includes(query.toLowerCase()))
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
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + qty, unitCost: c }
            : i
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
  }, [cart, selectedSupplierId]);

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
      <SectionHeader title="Record Purchase" subtitle="Add stock from supplier" style={styles.header} />

      {/* Supplier selection */}
      <PremiumCard bordered padding="md" style={styles.card}>
        <ThemedText variant="label" color="textSecondary" style={styles.label}>
          Supplier
        </ThemedText>
        <View style={styles.supplierList}>
          {suppliers?.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => setSelectedSupplierId(s.id)}
              style={[
                styles.supplierChip,
                selectedSupplierId === s.id && styles.supplierChipActive,
              ]}
            >
              <ThemedText variant="body" weight="semibold" color={selectedSupplierId === s.id ? theme.colors.brandDark : theme.colors.text} style={styles.supplierName}>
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
      <ThemedView style={styles.searchCard} bg="surface">
        <SearchField
          placeholder="Search products by name, SKU, or barcode…"
          value={query}
          onChangeText={setQuery}
          containerStyle={styles.searchContainer}
        />
      </ThemedView>

      {/* Product results */}
      {filtered.length === 0 ? (
        <EmptyState title={query ? "No products found" : "No products"} subtitle="Add products first in Inventory." />
      ) : (
        <View style={styles.listContainer}>
          {filtered.map((product) => {
            const inCart = cart.find((i) => i.product.id === product.id);
            return (
              <Pressable key={product.id} style={styles.productRow}>
                <ThemedView style={styles.rowContent} bg="surface">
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
                      <ThemedText variant="body" weight="bold" color={theme.colors.brandDark} style={styles.rowQty}>
                        ×{inCart.quantity}
                      </ThemedText>
                    ) : (
                      <AnimatedButton variant="outline" size="sm" onPress={() => handleAddToCart(product)} haptic={false}>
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
        <ThemedView style={styles.cartCard} bg="surface">
          <SectionHeader title="Purchase Items" style={styles.sectionHeader} />
          <View style={styles.cartItems}>
            {cart.map((item) => (
              <ThemedView key={item.product.id} style={styles.cartItem} bg="surface">
                <ThemedView style={styles.cartItemLeft}>
                  <ThemedText variant="body" weight="semibold" color="text" style={styles.cartItemName}>
                    {item.product.name}
                  </ThemedText>
                  <ThemedText variant="caption" color="textSecondary" style={styles.cartItemMeta}>
                    {item.quantity} × {formatMoney(item.unitCost)} = {formatMoney(item.unitCost * item.quantity)}
                  </ThemedText>
                </ThemedView>
                <AnimatedButton variant="danger" size="sm" onPress={() => handleRemoveFromCart(item.product.id)} haptic={false}>
                  Remove
                </AnimatedButton>
              </ThemedView>
            ))}
          </View>
          <ThemedView style={styles.cartTotal}>
            <ThemedText variant="body" color="textSecondary" style={styles.totalLabel}>
              Subtotal
            </ThemedText>
            <ThemedText variant="body" weight="bold" color={theme.colors.text} style={styles.totalValue}>
              {formatMoney(subtotal)}
            </ThemedText>
          </ThemedView>
        </ThemedView>
      )}

      <View style={styles.fabContainer}>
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
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 12 },
  card: { marginHorizontal: 20, marginBottom: 12 },
  label: { fontSize: 12, textTransform: "uppercase", marginBottom: 8 },
  supplierList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  supplierChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  supplierChipActive: {
    borderColor: "#0F766E",
    backgroundColor: "#E0F2F1",
  },
  supplierName: { fontSize: 13 },
  noSuppliers: { fontSize: 13, textAlign: "center", paddingVertical: 8 },
  searchCard: { marginHorizontal: 20, marginBottom: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  searchContainer: {},
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
  listContainer: { paddingHorizontal: 20 },
  productRow: { marginBottom: 8 },
  rowContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rowLeft: { flex: 1 },
  rowName: { fontSize: 15, marginBottom: 2 },
  rowSku: { fontSize: 13 },
  rowRight: { alignItems: "flex-end" },
  rowQty: { fontSize: 16 },
  cartCard: { marginHorizontal: 20, marginBottom: 16, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  sectionHeader: { marginBottom: 10 },
  cartItems: { marginBottom: 12 },
  cartItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  cartItemLeft: { flex: 1 },
  cartItemName: { fontSize: 14 },
  cartItemMeta: { fontSize: 13 },
  cartTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  totalLabel: { fontSize: 14 },
  totalValue: { fontSize: 18, fontWeight: "800" },
  fabContainer: { marginHorizontal: 20, marginBottom: 30 },
});
