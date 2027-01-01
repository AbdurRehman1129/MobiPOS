import { useStockPrompt } from "@/components/stock-prompt";
/**
 * Product detail screen — premium.
 * Full product info, serialized device records, stock movement history,
 * and stock adjustment / archive actions. All business logic (SQLite queries,
 * Zustand-agnostic data loading) is unchanged; only the UI is upgraded.
 */

import { Alert, FlatList, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import {
  AnimatedButton,
  Badge,
  EmptyState,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/types";
import {
  getProductById,
  setProductArchived,
  deleteProduct,
  setStockQuantity,
  createStockMovement,
  listStockMovementsForProduct,
  listSerializedDevicesForProduct,
  type ProductWithCategory,
  type StockMovement,
} from "@/db";
import { BorderRadius, Spacing } from "@/theme/tokens";

type MovementWithProduct = StockMovement & { productName?: string | null };

export default function ProductDetail() {
  const { promptStock, stockDialog } = useStockPrompt();
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const params = useLocalSearchParams();
  const productId = typeof params.id === "string" ? params.id : undefined;

  const [product, setProduct] = useState<ProductWithCategory | null>(null);
  const [movements, setMovements] = useState<MovementWithProduct[]>([]);
  const [devices, setDevices] = useState<Awaited<ReturnType<typeof listSerializedDevicesForProduct>>>([]);
  const [loading, setLoading] = useState(!!productId);
  const [error, setError] = useState<string | null>(productId ? null : "No product specified");

  const load = useCallback(async () => {
    try {
      const [p, movements, devices] = await Promise.all([
        getProductById(productId!),
        listStockMovementsForProduct(productId!),
        listSerializedDevicesForProduct(productId!),
      ]);
      if (!p) {
        setError("Product not found");
        return;
      }
      setProduct(p);
      setMovements(movements);
      setDevices(devices);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (!productId) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [productId, load]);

  const handleAdjustStock = async () => {
    if (!product) return;
    const input = await promptStock(
      "Adjust stock",
      `Current stock: ${product.stockQuantity}`,
      String(product.stockQuantity),
    );
    if (input === null) return;
    const qty = Number(input);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
      Alert.alert("Invalid quantity", "Please enter a non-negative whole number.");
      return;
    }
    try {
      await createStockMovement({
        productId: product.id,
        type: "adjustment",
        quantity: Math.abs(qty - product.stockQuantity),
        previousStock: product.stockQuantity,
        newStock: qty,
        notes: "Manual stock adjustment",
      });
      await setStockQuantity({ userId: user!.id, role: user!.role }, product.id, qty);
      await load();
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update stock");
    }
  };

  const handleArchive = async () => {
    if (!product) return;
    await setProductArchived({ userId: user!.id, role: user!.role }, product.id, !product.isArchived);
    await load();
  };

  const handleDelete = async () => {
    if (!product) return;
    Alert.alert("Delete product", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteProduct({ userId: user!.id, role: user!.role }, product.id);
            router.back();
          } catch (err) {
            Alert.alert("Error", err instanceof Error ? err.message : "Failed to delete product");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <ThemedView style={styles.container} flex={1} bg="background">
        <ThemedView style={styles.center} px={Spacing.xl}>
          <ThemedText variant="bodySmall" color="textSecondary">
            Loading…
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }
  if (!product) {
    return (
      <ThemedView style={styles.container} flex={1} bg="background">
        <ThemedView style={styles.center} px={Spacing.xl}>
          {error && (
            <ThemedText variant="caption" color="error">
              {error}
            </ThemedText>
          )}
          <AnimatedButton variant="outline" size="md" onPress={() => router.back()} haptic={false}>
            Back
          </AnimatedButton>
        </ThemedView>
      </ThemedView>
    );
  }

  const outOfStock = product.stockQuantity <= 0;
  const lowStock = !outOfStock && product.stockQuantity <= product.minStockAlert;

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
          <ThemedView style={styles.headerRow}>
            <ThemedText variant="heading" weight="bold" color="text" style={styles.title}>
              {product.name}
            </ThemedText>
            {product.isArchived && <Badge variant="error">Archived</Badge>}
          </ThemedView>
          <ThemedView style={styles.metaRow}>
            {product.categoryName && (
              <ThemedText variant="caption" color="textSecondary" style={styles.meta}>
                {product.categoryName}
              </ThemedText>
            )}
            {product.isSerialized && (
              <ThemedText variant="caption" color="textSecondary" style={styles.meta}>
                • Serialized
              </ThemedText>
            )}
          </ThemedView>
          <ThemedView style={styles.tags} mt={Spacing.sm}>
            {outOfStock && <Badge variant="error">Out of stock</Badge>}
            {lowStock && <Badge variant="warning">Low stock</Badge>}
            {!outOfStock && !lowStock && <Badge variant="success">In stock</Badge>}
          </ThemedView>
        </ThemedView>

        {/* Product info card */}
        <PremiumCard
          bordered
          padding="md"
          style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg }]}
        >
          <ThemedView style={styles.row2}>
            <ThemedView style={styles.stat}>
              <ThemedText variant="caption" color="textSecondary">
                Selling price
              </ThemedText>
              <ThemedText variant="body" weight="semibold" color="text">
                {product.sellingPrice != null ? formatMoney(product.sellingPrice) : "—"}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.stat}>
              <ThemedText variant="caption" color="textSecondary">
                Buying price
              </ThemedText>
              <ThemedText variant="body" weight="semibold" color="text">
                {product.buyingPrice != null ? formatMoney(product.buyingPrice) : "—"}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.stat}>
              <ThemedText variant="caption" color="textSecondary">
                Stock
              </ThemedText>
              <ThemedText variant="body" weight="semibold" color="text">
                {product.stockQuantity}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.stat}>
              <ThemedText variant="caption" color="textSecondary">
                Alert at
              </ThemedText>
              <ThemedText variant="body" weight="semibold" color="text">
                {product.minStockAlert}
              </ThemedText>
            </ThemedView>
          </ThemedView>
          {product.sku || product.barcode ? (
            <ThemedView style={styles.row2} mt={Spacing.md}>
              {product.sku && (
                <ThemedView style={styles.stat}>
                  <ThemedText variant="caption" color="textSecondary">
                    SKU
                  </ThemedText>
                  <ThemedText variant="body" weight="semibold" color="text">
                    {product.sku}
                  </ThemedText>
                </ThemedView>
              )}
              {product.barcode && (
                <ThemedView style={styles.stat}>
                  <ThemedText variant="caption" color="textSecondary">
                    Barcode
                  </ThemedText>
                  <ThemedText variant="body" weight="semibold" color="text">
                    {product.barcode}
                  </ThemedText>
                </ThemedView>
              )}
            </ThemedView>
          ) : null}
          {product.description && (
            <ThemedView
              style={[
                styles.note,
                { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceElevated },
              ]}
              mt={Spacing.md}
            >
              <ThemedText variant="caption" color="textSecondary" style={styles.noteLabel}>
                Description
              </ThemedText>
              <ThemedText variant="body" color="text" style={styles.noteText}>
                {product.description}
              </ThemedText>
            </ThemedView>
          )}
          {product.supplier || product.warranty || product.purchaseDate ? (
            <ThemedView style={styles.row2} mt={Spacing.md}>
              {product.supplier && (
                <ThemedView style={styles.stat}>
                  <ThemedText variant="caption" color="textSecondary">
                    Supplier
                  </ThemedText>
                  <ThemedText variant="body" weight="semibold" color="text">
                    {product.supplier}
                  </ThemedText>
                </ThemedView>
              )}
              {product.warranty && (
                <ThemedView style={styles.stat}>
                  <ThemedText variant="caption" color="textSecondary">
                    Warranty
                  </ThemedText>
                  <ThemedText variant="body" weight="semibold" color="text">
                    {product.warranty}
                  </ThemedText>
                </ThemedView>
              )}
              {product.purchaseDate && (
                <ThemedView style={styles.stat}>
                  <ThemedText variant="caption" color="textSecondary">
                    Purchase date
                  </ThemedText>
                  <ThemedText variant="body" weight="semibold" color="text">
                    {product.purchaseDate}
                  </ThemedText>
                </ThemedView>
              )}
            </ThemedView>
          ) : null}
        </PremiumCard>

        {/* Serialized devices */}
        {product.isSerialized && (
          <ThemedView style={styles.section} mx={Spacing.xl} mb={Spacing.lg}>
            <SectionHeader title="Device records" subtitle={`${devices.length} registered`} />
            {devices.length === 0 ? (
              <EmptyState
                icon="mobile"
                title="No device records yet"
                subtitle="Add IMEI/serial in the product editor."
                style={styles.emptyState}
              />
            ) : (
              <FlatList
                scrollEnabled={false}
                data={devices}
                renderItem={({ item }) => (
                  <PremiumCard bordered padding="md" style={styles.deviceCard}>
                    <ThemedView style={styles.deviceRow}>
                      <View style={styles.deviceInfo}>
                        <ThemedText variant="body" weight="semibold" color="text">
                          {item.serialNumber || item.imei1 || "Untitled device"}
                        </ThemedText>
                        <ThemedText variant="caption" color="textSecondary" style={styles.deviceMeta}>
                          {item.imei1 && `IMEI 1: ${item.imei1}`}
                          {item.imei2 && ` • IMEI 2: ${item.imei2}`}
                        </ThemedText>
                      </View>
                      <Badge variant="default">{item.stockStatus}</Badge>
                    </ThemedView>
                  </PremiumCard>
                )}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.devicesList}
              />
            )}
          </ThemedView>
        )}

        {/* Stock movements */}
        <ThemedView style={styles.section} mx={Spacing.xl} mb={Spacing.xxxl}>
          <SectionHeader title="Stock movements" subtitle={`${movements.length} recorded`} />
          {movements.length === 0 ? (
            <EmptyState
              icon="info"
              title="No stock movements yet"
              subtitle="Movements will appear here as stock changes."
              style={styles.emptyState}
            />
          ) : (
            <FlatList
              scrollEnabled={false}
              data={movements}
              renderItem={({ item }) => (
                <View style={[styles.movementRow, { borderBottomColor: theme.colors.surfaceElevated }]}>
                  <ThemedView style={styles.movementContent}>
                    <ThemedView style={styles.movementInfo}>
                      <ThemedText
                        variant="bodySmall"
                        weight="semibold"
                        color="text"
                        style={styles.movementType}
                      >
                        {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                      </ThemedText>
                      <ThemedText variant="caption" color="textSecondary" style={styles.movementMeta}>
                        {item.quantity} × {item.unitCost != null ? formatMoney(item.unitCost) : "—"}
                        {item.notes ? ` • ${item.notes}` : ""}
                      </ThemedText>
                    </ThemedView>
                    <ThemedView style={styles.movementStock}>
                      <ThemedText variant="caption" color="textSecondary">
                        {item.previousStock} → {item.newStock}
                      </ThemedText>
                    </ThemedView>
                    <ThemedText variant="caption" color="textSecondary" style={styles.movementDate}>
                      {new Date(item.createdAt).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </ThemedText>
                  </ThemedView>
                </View>
              )}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.movementsList}
            />
          )}
        </ThemedView>
      </ScrollView>

      {/* Action buttons */}
      <ThemedView style={styles.actionsBar} px={Spacing.xl} pb={Spacing.xxl}>
        <ThemedView style={styles.actionsRow}>
          <AnimatedButton
            variant="outline"
            size="md"
            onPress={() => router.push(`/(tabs)/product-form?id=${product.id}`)}
            disabled={!isAdmin}
            haptic={false}
          >
            Edit
          </AnimatedButton>
          <AnimatedButton
            variant={product.isArchived ? "secondary" : "danger"}
            size="md"
            onPress={handleArchive}
            disabled={!isAdmin}
            haptic
          >
            {product.isArchived ? "Restore" : "Archive"}
          </AnimatedButton>
          <AnimatedButton variant="ghost" size="md" onPress={handleAdjustStock} haptic>
            Adjust Stock
          </AnimatedButton>
        </ThemedView>
        {isAdmin && !product.isArchived ? (
          <AnimatedButton
            variant="danger"
            size="sm"
            onPress={handleDelete}
            haptic={false}
            style={styles.deleteButton}
          >
            Delete product
          </AnimatedButton>
        ) : null}
      </ThemedView>
      {stockDialog}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 120 },
  header: {},
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: {},
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginTop: Spacing.xs },
  meta: {},
  tags: { flexDirection: "row", gap: Spacing.sm },
  card: { borderRadius: BorderRadius.lg },
  row2: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  stat: { flex: 1 },
  note: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  noteLabel: {},
  noteText: { marginTop: Spacing.xs },
  section: { marginBottom: Spacing.xs },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  deviceCard: { marginBottom: Spacing.sm },
  deviceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  deviceInfo: { flex: 1 },
  deviceMeta: { marginTop: Spacing.xs },
  devicesList: { paddingHorizontal: Spacing.xl },
  movementsList: { paddingHorizontal: Spacing.xl },
  movementRow: {
    borderBottomWidth: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  movementContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  movementInfo: { flex: 1 },
  movementType: {},
  movementMeta: { marginTop: Spacing.xs },
  movementStock: { minWidth: 70, textAlign: "right" },
  movementDate: { marginLeft: Spacing.sm },
  actionsBar: {},
  actionsRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  deleteButton: { alignSelf: "center", marginTop: Spacing.sm },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
});
