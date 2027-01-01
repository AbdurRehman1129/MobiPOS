/**
 * Product add / edit form.
 * Supports ordinary accessories (weighted-average costing) and serialized
 * mobile phones (IMEI/serial tracking).
 * All business logic (Zod schema, SQLite writes, stock movements, audit trail)
 * is unchanged; only the UI is upgraded.
 */

import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { randomUUID } from "expo-crypto";

import { AnimatedButton, Card, Icon, Input, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { toMinorUnits, fromMinorUnits } from "@/types";
import { type ProductCondition } from "@/types/product";
import { useTheme } from "@/hooks/use-theme";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProductById,
  createStockMovement,
  listSerializedDevicesForProduct,
  createSerializedDevice,
  listCategories,
  type Category,
  type Product,
} from "@/db";
import { useInventoryStore } from "@/stores/inventory";
import { Spacing, BorderRadius } from "@/theme/tokens";

const schema = z.object({
  categoryId: z.string().min(1, "Select a category"),
  name: z.string().min(1, "Product name is required").max(200),
  brand: z.string().optional(),
  model: z.string().optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  sellingPrice: z.number().min(0, "Price must be positive"),
  buyingPrice: z.number().min(0).optional().nullable(),
  stockQuantity: z
    .preprocess((val) => (val === "" || val == null ? undefined : Number(val)), z.number().int().min(0, "Stock cannot be negative")),
  minStockAlert: z.preprocess(
    (val) => (val === "" || val == null ? undefined : Number(val)),
    z.number().int().min(0)
  ),
  isSerialized: z.boolean().default(false),
  supplier: z.string().optional(),
  purchaseDate: z.string().optional(),
  warranty: z.string().optional(),
  notes: z.string().optional(),
  // Serialized device fields
  imei1: z.string().optional(),
  imei2: z.string().optional(),
  serialNumber: z.string().optional(),
  ram: z.string().optional(),
  storage: z.string().optional(),
  color: z.string().optional(),
  condition: z.string().optional(),
  ptaApproved: z.boolean().default(false),
});

type FormValues = z.infer<typeof schema>;

export default function ProductForm() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const {
    categories: storeCategories,
    loadProducts,
    loadCategories,
  } = useInventoryStore();
  const isAdmin = user?.role === "admin";

  const params = useLocalSearchParams();
  const productId = typeof params.id === "string" ? params.id : undefined;
  const [mode, setMode] = useState<"add" | "edit">(productId ? "edit" : "add");
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(!!productId);
  const [saving, setSaving] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serializedDevices, setSerializedDevices] = useState<SerializedDeviceType[]>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      categoryId: "",
      name: "",
      brand: "",
      model: "",
      sku: "",
      barcode: "",
      description: "",
      sellingPrice: 0,
      buyingPrice: null,
      stockQuantity: 0,
      minStockAlert: 0,
      isSerialized: false,
      supplier: "",
      purchaseDate: "",
      warranty: "",
      notes: "",
      imei1: "",
      imei2: "",
      serialNumber: "",
      ram: "",
      storage: "",
      color: "",
      condition: "new",
      ptaApproved: false,
    },
  });

  const loadProduct = useCallback(async (id: string) => {
    try {
      const p = await getProductById(id);
      if (!p) {
        setError("Product not found");
        return;
      }
      setProduct(p);
      form.reset({
        categoryId: p.categoryId ?? "",
        name: p.name,
        brand: p.brand ?? "",
        model: p.model ?? "",
        sku: p.sku ?? "",
        barcode: p.barcode ?? "",
        description: p.description ?? "",
        sellingPrice: fromMinorUnits(p.sellingPrice),
        buyingPrice: p.buyingPrice != null ? fromMinorUnits(p.buyingPrice) : undefined,
        stockQuantity: p.stockQuantity,
        minStockAlert: p.minStockAlert,
        isSerialized: p.isSerialized,
        supplier: p.supplier ?? "",
        purchaseDate: p.purchaseDate ?? "",
        warranty: p.warranty ?? "",
        notes: p.notes ?? "",
        imei1: "",
        imei2: "",
        serialNumber: "",
        ram: "",
        storage: "",
        color: "",
        condition: "new",
        ptaApproved: false,
      });
      if (p.isSerialized) {
        const devices = await listSerializedDevicesForProduct(p.id);
        setSerializedDevices(devices);
        if (devices[0]) {
          form.setValue("imei1", devices[0].imei1 ?? "");
          form.setValue("imei2", devices[0].imei2 ?? "");
          form.setValue("serialNumber", devices[0].serialNumber ?? "");
          form.setValue("ram", devices[0].ram ?? "");
          form.setValue("storage", devices[0].storage ?? "");
          form.setValue("color", devices[0].color ?? "");
          form.setValue("condition", devices[0].condition ?? "new");
          form.setValue("ptaApproved", devices[0].ptaApproved ?? false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load product");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (productId) {
      const timer = setTimeout(() => void loadProduct(productId), 0);
      return () => clearTimeout(timer);
    }
  }, [productId, loadProduct]);

  const selectCategory = useCallback((category: Category) => {
    form.setValue("categoryId", category.id);
    setCategoryModal(false);
  }, []);

  const onSubmit = async (values: FormValues) => {
    setError(null);
    setSaving(true);
    const actor = { userId: user!.id, role: user!.role };
    try {
      const sellingPrice = toMinorUnits(values.sellingPrice);
      const buyingPrice = values.buyingPrice != null ? toMinorUnits(values.buyingPrice) : null;

      if (mode === "edit" && product) {
        await updateProduct(actor, product.id, {
          categoryId: values.categoryId || null,
          name: values.name,
          brand: values.brand || null,
          model: values.model || null,
          description: values.description || null,
          sku: values.sku || null,
          barcode: values.barcode || null,
          buyingPrice,
          sellingPrice,
          stockQuantity: values.stockQuantity,
          minStockAlert: values.minStockAlert,
          supplier: values.supplier || null,
          purchaseDate: values.purchaseDate || null,
          warranty: values.warranty || null,
          notes: values.notes || null,
          isSerialized: values.isSerialized,
        });

        // Audit stock quantity changes as adjustments.
        if (values.stockQuantity !== product.stockQuantity) {
          await createStockMovement({
            productId: product.id,
            type: "adjustment",
            quantity: Math.abs(values.stockQuantity - product.stockQuantity),
            previousStock: product.stockQuantity,
            newStock: values.stockQuantity,
            unitCost: buyingPrice,
            notes: "Stock adjusted from product editor",
          });
        }

        if (values.isSerialized) {
          const existing = await listSerializedDevicesForProduct(product.id);
          if (existing.length === 0) {
            await createSerializedDevice({
              productId: product.id,
              imei1: values.imei1 || null,
              imei2: values.imei2 || null,
              serialNumber: values.serialNumber || null,
              ram: values.ram || null,
              storage: values.storage || null,
              color: values.color || null,
              condition: (values.condition as ProductCondition) || "new",
              ptaApproved: values.ptaApproved,
              stockStatus: "in_stock",
            });
          }
        }
      } else {
        const id = randomUUID();
        await createProduct(actor, {
          id,
          categoryId: values.categoryId || null,
          name: values.name,
          brand: values.brand || null,
          model: values.model || null,
          description: values.description || null,
          sku: values.sku || null,
          barcode: values.barcode || null,
          buyingPrice,
          sellingPrice,
          stockQuantity: values.stockQuantity,
          minStockAlert: values.minStockAlert,
          supplier: values.supplier || null,
          purchaseDate: values.purchaseDate || null,
          warranty: values.warranty || null,
          notes: values.notes || null,
          isSerialized: values.isSerialized,
        });

        if (values.stockQuantity > 0) {
          await createStockMovement({
            productId: id,
            type: "purchase",
            quantity: values.stockQuantity,
            previousStock: 0,
            newStock: values.stockQuantity,
            unitCost: buyingPrice,
            notes: "Opening stock",
          });
        }

        if (values.isSerialized) {
          await createSerializedDevice({
            productId: id,
            imei1: values.imei1 || null,
            imei2: values.imei2 || null,
            serialNumber: values.serialNumber || null,
            ram: values.ram || null,
            storage: values.storage || null,
            color: values.color || null,
            condition: (values.condition as ProductCondition) || "new",
            ptaApproved: values.ptaApproved,
            stockStatus: "in_stock",
          });
        }
      }

      await loadProducts();
      await loadCategories();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    Alert.alert(
      "Delete product",
      "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const actor = { userId: user!.id, role: user!.role };
              await deleteProduct(actor, product.id);
              await loadProducts();
              router.back();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to delete product");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <ThemedView style={styles.container} flex={1}>
        <ThemedView style={styles.center}>
          <ThemedText variant="bodySmall" color="textSecondary">
            Loading…
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  const categories = storeCategories;
  const buyingPriceValue = form.getValues("buyingPrice");
  const buyingPriceText =
    buyingPriceValue != null ? String(fromMinorUnits(buyingPriceValue)) : "";

  return (
    <ThemedView style={styles.container} flex={1}>
      <KeyboardAvoidingView behavior="padding" style={styles.avoider} enabled>
        <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
          <AnimatedButton
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            haptic={false}
            accessibilityLabel="Go back"
            style={styles.back}
          >
            <Icon name="cross" size={18} color={theme.colors.text} />
          </AnimatedButton>
          <ThemedText variant="heading" weight="bold" style={styles.title}>
            {mode === "edit" ? "Edit Product" : "New Product"}
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
            {mode === "edit" ? product?.name : "Add a new product to inventory"}
          </ThemedText>
        </ThemedView>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {error && (
            <ThemedView
              style={[
                styles.errorBanner,
                { backgroundColor: theme.colors.errorLight, borderColor: theme.colors.error },
              ]}
              mx={Spacing.xl}
              mb={Spacing.md}
            >
              <ThemedText variant="caption" color="error" style={styles.errorText}>
                {error}
              </ThemedText>
            </ThemedView>
          )}

          <Card padding="md" style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg }]}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              {/* Category */}
              <ThemedView style={styles.section}>
                <SectionHeader title="Category" />
                <Pressable
                  onPress={() => setCategoryModal(true)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Select category"
                  style={[
                    styles.categoryInput,
                    { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                  ]}
                >
                  <ThemedText variant="body" color="text" style={styles.categoryLabel}>
                    {categories.find((c) => c.id === form.getValues("categoryId"))?.name ||
                      "Select category"}
                  </ThemedText>
                </Pressable>
                {form.formState.errors.categoryId && (
                  <ThemedText variant="caption" color="error" style={styles.errorText}>
                    {form.formState.errors.categoryId.message}
                  </ThemedText>
                )}
              </ThemedView>

              {/* Basic info */}
              <ThemedView style={styles.section}>
                <SectionHeader title="Product details" />
                <Input
                  label="Product name"
                  placeholder="e.g. iPhone 14 128GB"
                  {...form.register("name")}
                  error={form.formState.errors.name?.message}
                />
                <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                  <Input
                    label="Brand"
                    placeholder="e.g. Samsung"
                    {...form.register("brand")}
                    error={form.formState.errors.brand?.message}
                    style={styles.flexInput}
                  />
                  <Input
                    label="Model"
                    placeholder="e.g. Galaxy S23"
                    {...form.register("model")}
                    error={form.formState.errors.model?.message}
                    style={styles.flexInput}
                  />
                </ThemedView>
                <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                  <Input
                    label="SKU"
                    placeholder="Stock keeping unit"
                    {...form.register("sku")}
                    error={form.formState.errors.sku?.message}
                    style={styles.flexInput}
                  />
                  <Input
                    label="Barcode"
                    placeholder="EAN / ISBN"
                    {...form.register("barcode")}
                    error={form.formState.errors.barcode?.message}
                    style={styles.flexInput}
                  />
                </ThemedView>
                <Input
                  label="Description"
                  placeholder="Optional details"
                  {...form.register("description")}
                  multiline
                  numberOfLines={3}
                />
              </ThemedView>

              {/* Pricing & stock */}
              <ThemedView style={styles.section}>
                <SectionHeader title="Pricing & stock" />
                <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                  <Input
                    label="Selling price (Rs)"
                    placeholder="0.00"
                    value={String(fromMinorUnits(form.getValues("sellingPrice")))}
                    onChangeText={(t) => {
                      const n = Number(t);
                      form.setValue("sellingPrice", Number.isFinite(n) ? toMinorUnits(n) : 0);
                    }}
                    keyboardType="numeric"
                    error={form.formState.errors.sellingPrice?.message}
                    style={styles.flexInput}
                  />
                  <Input
                    label="Buying price (Rs)"
                    placeholder="0.00"
                    value={buyingPriceText}
                    onChangeText={(t) => {
                      const n = Number(t);
                      form.setValue("buyingPrice", Number.isFinite(n) ? toMinorUnits(n) : null);
                    }}
                    keyboardType="numeric"
                    style={styles.flexInput}
                  />
                </ThemedView>
                <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                  <Input
                    {...form.register("stockQuantity")}
                    label="Stock quantity"
                    placeholder="0"
                    keyboardType="numeric"
                    error={form.formState.errors.stockQuantity?.message}
                    style={styles.flexInput}
                  />
                  <Input
                    {...form.register("minStockAlert")}
                    label="Low stock alert at"
                    placeholder="0"
                    keyboardType="numeric"
                    error={form.formState.errors.minStockAlert?.message}
                    style={styles.flexInput}
                  />
                </ThemedView>
                <ThemedView style={[styles.toggleRow, { marginTop: Spacing.md }]}>
                  <Switch
                    value={form.getValues("isSerialized")}
                    onValueChange={(v) => form.setValue("isSerialized", v)}
                    trackColor={{ false: theme.colors.surfaceHover, true: theme.colors.success }}
                    thumbColor={((value: boolean) => (value ? theme.colors.success : theme.colors.surface)) as any}
                  />
                  <ThemedText variant="body" style={styles.toggleLabel}>
                    Serialized phone (track by IMEI / serial)
                  </ThemedText>
                </ThemedView>
              </ThemedView>

              {/* Serialized device details */}
              {form.getValues("isSerialized") && (
                <ThemedView style={styles.section}>
                  <SectionHeader title="Phone details" />
                  <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                    <Input
                      label="IMEI 1"
                      placeholder="IMEI"
                      {...form.register("imei1")}
                      style={styles.flexInput}
                    />
                    <Input
                      label="IMEI 2"
                      placeholder="IMEI (dual SIM)"
                      {...form.register("imei2")}
                      style={styles.flexInput}
                    />
                  </ThemedView>
                  <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                    <Input
                      label="Serial number"
                      placeholder="Serial"
                      {...form.register("serialNumber")}
                      style={styles.flexInput}
                    />
                    <Input
                      label="Storage"
                      placeholder="e.g. 128GB"
                      {...form.register("storage")}
                      style={styles.flexInput}
                    />
                  </ThemedView>
                  <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                    <Input
                      label="RAM"
                      placeholder="e.g. 8GB"
                      {...form.register("ram")}
                      style={styles.flexInput}
                    />
                    <Input
                      label="Color"
                      placeholder="e.g. Midnight"
                      {...form.register("color")}
                      style={styles.flexInput}
                    />
                  </ThemedView>
                  <ThemedView style={[styles.row2, { marginTop: Spacing.md }]}>
                    <Input
                      label="Condition"
                      placeholder="new"
                      {...form.register("condition")}
                      style={styles.flexInput}
                    />
                    <ThemedView style={styles.toggleRow}>
                      <Switch
                        value={form.getValues("ptaApproved")}
                        onValueChange={(v) => form.setValue("ptaApproved", v)}
                        trackColor={{ false: theme.colors.surfaceHover, true: theme.colors.success }}
                        thumbColor={((value: boolean) => (value ? theme.colors.success : theme.colors.surface)) as any}
                      />
                      <ThemedText variant="body" style={styles.toggleLabel}>
                        PTA approved
                      </ThemedText>
                    </ThemedView>
                  </ThemedView>
                  {serializedDevices.length > 0 && (
                    <ThemedView style={styles.existingDevices} mt={Spacing.sm}>
                      <SectionHeader title="Existing device records" />
                      {serializedDevices.map((d) => (
                        <Card key={d.id} padding="sm" style={styles.deviceCard}>
                          <ThemedText variant="bodySmall" style={styles.deviceText}>
                            {d.serialNumber || d.imei1 || "Untitled device"} —{" "}
                            <ThemedText variant="caption" color="textSecondary">
                              {d.stockStatus}
                            </ThemedText>
                          </ThemedText>
                        </Card>
                      ))}
                    </ThemedView>
                  )}
                </ThemedView>
              )}

              <ThemedView style={styles.actions} mt={Spacing.lg}>
                <AnimatedButton
                  variant="outline"
                  size="md"
                  onPress={() => router.back()}
                  disabled={saving}
                  haptic={false}
                  style={styles.cancelButton}
                >
                  Cancel
                </AnimatedButton>
                <AnimatedButton
                  variant="primary"
                  size="md"
                  loading={saving}
                  disabled={saving}
                  onPress={form.handleSubmit(onSubmit)}
                  haptic
                >
                  {mode === "edit" ? "Save Changes" : "Create Product"}
                </AnimatedButton>
              </ThemedView>
              {isAdmin && mode === "edit" && product ? (
                <AnimatedButton
                  variant="danger"
                  size="sm"
                  onPress={handleDelete}
                  disabled={saving}
                  haptic={false}
                  accessibilityLabel="Delete product"
                >
                  Delete Product
                </AnimatedButton>
              ) : null}
            </form>
          </Card>

          {/* Category picker modal */}
          <Modal visible={categoryModal} transparent={true} onRequestClose={() => setCategoryModal(false)}>
            <Pressable
              style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}
              onPress={() => setCategoryModal(false)}
            />
            <Pressable style={styles.modalBackground} onPress={(e) => e.stopPropagation()} />
            <View style={[styles.modalPaper, { backgroundColor: theme.colors.surface }]}>
              <ThemedView style={styles.modalHeader} px={Spacing.md} py={Spacing.sm}>
                <ThemedText variant="heading" weight="bold" style={styles.modalTitle}>
                  Select Category
                </ThemedText>
                <AnimatedButton
                  variant="ghost"
                  size="sm"
                  onPress={() => setCategoryModal(false)}
                  haptic={false}
                  accessibilityLabel="Close"
                >
                  <Icon name="cross" size={18} color={theme.colors.textMuted} />
                </AnimatedButton>
              </ThemedView>
              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalList}>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    onPress={() => selectCategory(category)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={category.name}
                    style={[styles.modalRow, { borderBottomColor: theme.colors.surfaceHover }]}
                  >
                    <ThemedText variant="body">{category.name}</ThemedText>
                  </Pressable>
                ))}
                {categories.length === 0 && (
                  <ThemedText variant="caption" color="textSecondary" style={styles.modalEmpty}>
                    No categories available. Add one in Categories first.
                  </ThemedText>
                )}
              </ScrollView>
            </View>
          </Modal>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  avoider: {},
  center: { alignItems: "center", justifyContent: "center", padding: Spacing.xl },
  header: {},
  back: { marginBottom: Spacing.sm },
  title: {},
  subtitle: { marginTop: Spacing.xs },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl },
  card: { borderRadius: BorderRadius.lg },
  section: { marginBottom: Spacing.md },
  row2: { flexDirection: "row", gap: Spacing.sm },
  flexInput: { flex: 1 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  toggleLabel: {},
  categoryInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  categoryLabel: {},
  errorBanner: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  errorText: {},
  actions: { flexDirection: "row", gap: Spacing.sm },
  cancelButton: { flex: 1 },
  modalOverlay: {
    ...StyleSheet.absoluteFill,
  },
  modalBackground: { ...StyleSheet.absoluteFill },
  modalPaper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "60%",
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: {},
  modalClose: { padding: Spacing.xs },
  modalList: { maxHeight: 300 },
  modalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  modalEmpty: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.lg, textAlign: "center" },
  existingDevices: {},
  deviceCard: { marginBottom: Spacing.sm },
  deviceText: {},
});

type SerializedDeviceType = {
  id: string;
  productId: string;
  imei1: string | null;
  imei2: string | null;
  serialNumber: string | null;
  stockStatus: string;
};
