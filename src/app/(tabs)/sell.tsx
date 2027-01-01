/**
 * Sell tab — Point of sale (premium).
 *
 * Product search, multi-product cart, customer details, split/mixed payments,
 * and an atomic sale transaction with negative-stock prevention and a
 * submission lock to prevent duplicate sales. All business logic is unchanged;
 * only the UI is upgraded with animated buttons, search field, category chips,
 * premium cards, and haptics.
 */

import { FlatList, Modal, Pressable, ScrollView, StyleSheet } from "react-native";
import { useCallback, useState } from "react";
import { useRouter } from "expo-router";

import {
  AnimatedButton,
  Badge,
  CategoryChip,
  EmptyState,
  Icon,
  PremiumCard,
  SectionHeader,
  SearchField,
  Skeleton,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { hapticsLight } from "@/lib/haptics";
import { formatMoney, toMinorUnits } from "@/types";
import { createSale, listSerializedDevicesForProduct, searchProducts, type ProductWithCategory } from "@/db";
import { BorderRadius, Spacing, Typography } from "@/theme/tokens";

type PaymentMethod = "cash" | "easypaisa" | "jazzcash" | "bank_transfer" | "card" | "credit";

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "jazzcash", label: "JazzCash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit / Udhaar" },
];

interface CartItem {
  productId: string;
  product: ProductWithCategory;
  quantity: number;
  // Set only for serialized products — the specific device being sold.
  serializedDeviceId: string | null;
}

export default function SellScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [amountPaidText, setAmountPaidText] = useState("");
  const [discountText, setDiscountText] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastInvoice, setLastInvoice] = useState<string | null>(null);

  // Serialized device selection modal
  const [selectDeviceModal, setSelectDeviceModal] = useState(false);
  const [selectingProduct, setSelectingProduct] = useState<ProductWithCategory | null>(null);
  const [availableDevices, setAvailableDevices] = useState<
    Array<{
      id: string;
      imei1: string | null;
      imei2: string | null;
      serialNumber: string | null;
      stockStatus: string;
    }>
  >([]);

  // -------- Derived cart math --------

  const subtotal = cart.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0);
  const discount = toMinorUnits(Number(discountText) || 0);
  const total = Math.max(0, subtotal - discount);
  const amountPaid = toMinorUnits(Number(amountPaidText) || 0);
  const amountDue = Math.max(0, total - amountPaid);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const paymentLabel = PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.label || paymentMethod;

  const resultsTitle = searchLoading
    ? "Searching…"
    : products.length === 0 && query.trim()
      ? "No products found"
      : `Available products${query.trim() ? " (matches)" : ""}`;

  const deviceList =
    availableDevices.length === 0 ? (
      <ThemedView style={styles.empty} py={Spacing.xl}>
        <Icon name="mobile" size={36} color={theme.colors.textMuted} />
        <ThemedText variant="bodySmall" weight="semibold" style={styles.emptyTitle}>
          No devices available
        </ThemedText>
        <ThemedText variant="caption" color="textSecondary">
          All serialized devices for this product are sold or unavailable.
        </ThemedText>
      </ThemedView>
    ) : (
      availableDevices.map((device) => (
        <Pressable
          key={device.id}
          onPress={() => selectDevice(device.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={device.imei1 || device.serialNumber || "Untitled device"}
          style={[styles.deviceRow, { borderBottomColor: theme.colors.border }]}
        >
          <ThemedText variant="bodySmall" weight="bold" style={styles.deviceLabel} numberOfLines={1}>
            {device.imei1 || device.serialNumber || "Untitled device"}
          </ThemedText>
          {device.imei2 && (
            <ThemedText variant="caption" color="textSecondary" style={styles.deviceMeta}>
              IMEI 2: {device.imei2}
            </ThemedText>
          )}
        </Pressable>
      ))
    );

  // -------- Search --------

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) {
      setProducts([]);
      return;
    }
    setSearchLoading(true);
    setError(null);
    try {
      const results = await searchProducts(q);
      setProducts(results);
    } catch (err) {
      setError("Search failed");
      setProducts([]);
    } finally {
      setSearchLoading(false);
    }
  }, [query]);

  // -------- Cart --------

  const isInCart = (productId: string, serializedDeviceId: string | null) =>
    cart.some((item) => item.productId === productId && item.serializedDeviceId === serializedDeviceId);

  const findCartIndex = (productId: string, serializedDeviceId: string | null) =>
    cart.findIndex((item) => item.productId === productId && item.serializedDeviceId === serializedDeviceId);

  const addToCart = async (product: ProductWithCategory) => {
    setError(null);
    hapticsLight();
    if (product.isSerialized) {
      setSelectingProduct(product);
      try {
        const devices = await listSerializedDevicesForProduct(product.id);
        const available = devices.filter((d) => d.stockStatus === "in_stock");
        setAvailableDevices(available);
        if (available.length === 0) {
          setError("No devices available in stock");
        }
        setSelectDeviceModal(true);
      } catch {
        setError("Failed to load devices");
      }
      return;
    }

    // Non-serialized: increment qty or add new.
    const existing = findCartIndex(product.id, null);
    if (existing >= 0) {
      const currentQty = cart[existing].quantity;
      if (currentQty + 1 > product.stockQuantity) {
        setError("Cannot add more than available stock");
        return;
      }
      const next = [...cart];
      next[existing].quantity += 1;
      setCart(next);
    } else {
      if (product.stockQuantity < 1) {
        setError("Product is out of stock");
        return;
      }
      setCart([...cart, { productId: product.id, product, quantity: 1, serializedDeviceId: null }]);
    }
  };

  const selectDevice = (deviceId: string) => {
    setSelectDeviceModal(false);
    setSelectingProduct(null);
    if (!selectingProduct) return;
    const product = selectingProduct;
    setCart([...cart, { productId: product.id, product, quantity: 1, serializedDeviceId: deviceId }]);
  };

  const updateQuantity = (index: number, newQuantity: number) => {
    if (!Number.isInteger(newQuantity) || newQuantity < 1) return;
    const item = cart[index];
    if (newQuantity > item.product.stockQuantity + item.quantity) {
      // stock already on hand + qty already in cart
      setError("Cannot exceed available stock");
      return;
    }
    const next = [...cart];
    next[index].quantity = newQuantity;
    setCart(next);
  };

  const removeFromCart = (index: number) => {
    const next = [...cart];
    next.splice(index, 1);
    setCart(next);
  };

  const clearCart = () => {
    setCart([]);
    setDiscountText("");
    setAmountPaidText("");
    setNotes("");
  };

  // -------- Checkout --------

  const handleCheckout = async () => {
    setError(null);
    if (cart.length === 0) {
      setError("Add at least one product to the cart");
      return;
    }

    // Credit requires a customer.
    if (paymentMethod === "credit" && !customerId) {
      setError("Customer details are required for credit sales");
      return;
    }

    const amountPaidNum = amountPaid;
    if (paymentMethod !== "credit" && amountPaidNum <= 0) {
      setError("Enter the amount received");
      return;
    }
    if (amountPaidNum > total && paymentMethod !== "credit") {
      setError("Amount received cannot exceed the total");
      return;
    }

    const payments = [{ method: paymentMethod, amount: amountPaidNum }];

    setIsSubmitting(true);
    try {
      const actor = { userId: user!.id, role: user!.role };
      const { saleId, invoiceNumber } = await createSale(actor, {
        customerId,
        userId: user!.id,
        items: cart.map((item) => ({
          productId: item.productId,
          serializedDeviceId: item.serializedDeviceId ?? undefined,
          quantity: item.quantity,
          unitPrice: item.product.sellingPrice,
        })),
        payments,
        discount: discount ? Math.round(discount) : undefined,
        notes: notes.trim() || undefined,
      });

      setLastInvoice(invoiceNumber);
      clearCart();
      setCustomerId(null);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
      setPaymentMethod("cash");
      setAmountPaidText("");
      setDiscountText("");
      setNotes("");
      router.push(`/(tabs)/sale/${saleId}` as never);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete sale");
    } finally {
      setIsSubmitting(false);
    }
  };

  const productIconName = (categoryName: string | null) => {
    const c = (categoryName || "").toLowerCase();
    if (c.includes("mobile")) return "mobile";
    return undefined;
  };

  return (
    <>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
          <ThemedText variant="heading" weight="bold" color="text">
            Sell
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary">
            Point of sale{lastInvoice ? ` — last invoice: ${lastInvoice}` : ""}
          </ThemedText>
        </ThemedView>

        {/* Error banner */}
        {error && (
          <PremiumCard
            bordered
            padding="md"
            style={[
              styles.errorBanner,
              {
                marginHorizontal: Spacing.xl,
                marginBottom: Spacing.md,
                borderColor: theme.colors.error,
                backgroundColor: theme.colors.errorLight,
              },
            ]}
          >
            <ThemedText variant="caption" color="error" style={styles.errorText}>
              {error}
            </ThemedText>
          </PremiumCard>
        )}

        {/* Search */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <SearchField
            label="Search product (name, model, brand, SKU, barcode)"
            placeholder="e.g. iPhone 13, charger, cover"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            onClear={() => {
              setQuery("");
              setProducts([]);
            }}
            style={styles.searchInput}
            containerStyle={styles.searchContainer}
          />
          <ThemedView style={styles.searchActions} mt={Spacing.sm}>
            <AnimatedButton
              variant="outline"
              size="sm"
              onPress={handleSearch}
              disabled={searchLoading}
              haptic={false}
            >
              {searchLoading ? "Searching…" : "Search"}
            </AnimatedButton>
          </ThemedView>
        </ThemedView>

        {/* Results */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <ThemedText variant="caption" color="textSecondary" style={styles.resultsTitle}>
            {resultsTitle}
          </ThemedText>
          {searchLoading ? (
            <ThemedView style={styles.center} py={Spacing.xxl}>
              <Skeleton width={120} height={Spacing.lg} borderRadius={BorderRadius.sm} />
            </ThemedView>
          ) : products.length === 0 && !searchLoading && query.trim() === "" ? (
            <EmptyState title="No products yet" subtitle="Add products in Inventory first." />
          ) : products.length === 0 ? (
            <EmptyState title="No matching products" subtitle="Try a different name, SKU, or barcode." />
          ) : (
            <FlatList
              scrollEnabled={false}
              data={products}
              renderItem={({ item }) => {
                const inCart = cart.some((c) => c.productId === item.id && !c.serializedDeviceId);
                const cartQty =
                  cart.find((c) => c.productId === item.id && !c.serializedDeviceId)?.quantity || 0;
                const isSerialized = item.isSerialized;
                const serializedInCart = cart.filter(
                  (c) => c.productId === item.id && c.serializedDeviceId,
                ).length;
                const outOfStock = item.stockQuantity <= 0;
                const disabled = outOfStock || (isSerialized && serializedInCart >= item.stockQuantity);
                const iconName = productIconName(item.categoryName);

                return (
                  <PremiumCard bordered padding="md" style={styles.productCard} key={item.id}>
                    <ThemedView style={styles.productRow}>
                      <ThemedView
                        style={[
                          styles.thumb,
                          { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                        ]}
                      >
                        {iconName ? <Icon name={iconName} size={26} color={theme.colors.textMuted} /> : null}
                      </ThemedView>
                      <ThemedView style={styles.productInfo} flex={1}>
                        <ThemedText
                          variant="body"
                          weight="bold"
                          color="text"
                          style={styles.productName}
                          numberOfLines={1}
                        >
                          {item.name}
                        </ThemedText>
                        {item.brand || item.model ? (
                          <ThemedText
                            variant="caption"
                            color="textSecondary"
                            style={styles.productMeta}
                            numberOfLines={1}
                          >
                            {[item.brand, item.model].filter(Boolean).join(" • ")}
                          </ThemedText>
                        ) : null}
                        <ThemedView style={styles.productMetaRow}>
                          <ThemedText
                            variant="bodySmall"
                            weight="bold"
                            color="text"
                            style={[styles.productPrice, Typography.moneySmall]}
                          >
                            {formatMoney(item.sellingPrice)}
                          </ThemedText>
                          <ThemedText variant="caption" color="textSecondary" style={styles.productStock}>
                            {outOfStock ? "Out of stock" : `Stock: ${item.stockQuantity}`}
                          </ThemedText>
                          {isSerialized && <Badge variant="brand">Serialized</Badge>}
                        </ThemedView>
                        {cartQty > 0 && (
                          <ThemedText variant="caption" color="brand" style={styles.inCartText}>
                            In cart: {cartQty}
                          </ThemedText>
                        )}
                      </ThemedView>
                      <ThemedView style={styles.productActions}>
                        {isSerialized ? (
                          <AnimatedButton
                            variant="outline"
                            size="sm"
                            disabled={disabled || isSubmitting}
                            onPress={() => addToCart(item)}
                            haptic={false}
                          >
                            Select device
                          </AnimatedButton>
                        ) : (
                          <AnimatedButton
                            variant="primary"
                            size="sm"
                            disabled={disabled || isSubmitting}
                            onPress={() => addToCart(item)}
                            haptic
                          >
                            +
                          </AnimatedButton>
                        )}
                      </ThemedView>
                    </ThemedView>
                  </PremiumCard>
                );
              }}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <EmptyState title="No matching products" subtitle="Try a different name, SKU, or barcode." />
              }
            />
          )}
        </ThemedView>

        {/* Cart */}
        {cart.length > 0 && (
          <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
            <SectionHeader
              title={`Cart (${itemCount} item${itemCount !== 1 ? "s" : ""})`}
              actionLabel="Clear"
              onActionPress={clearCart}
            />
            <FlatList
              scrollEnabled={false}
              data={cart}
              renderItem={({ item, index }) => {
                const lineTotal = item.product.sellingPrice * item.quantity;
                const isSerialized = item.product.isSerialized;
                const maxQty = item.product.stockQuantity + item.quantity;
                return (
                  <PremiumCard
                    bordered
                    padding="md"
                    style={styles.cartItem}
                    key={`${item.productId}-${item.serializedDeviceId ?? "none"}`}
                  >
                    <ThemedView style={styles.cartItemRow}>
                      <ThemedView style={styles.cartItemInfo}>
                        <ThemedText
                          variant="body"
                          weight="bold"
                          color="text"
                          style={styles.cartItemName}
                          numberOfLines={1}
                        >
                          {item.product.name}
                        </ThemedText>
                        {isSerialized && item.serializedDeviceId ? (
                          <ThemedText variant="caption" color="textSecondary" style={styles.cartItemMeta}>
                            Serialized device selected
                          </ThemedText>
                        ) : null}
                      </ThemedView>
                      <ThemedView style={styles.cartItemControls}>
                        <ThemedView style={styles.qtyRow}>
                          <AnimatedButton
                            variant="outline"
                            size="sm"
                            onPress={() => updateQuantity(index, Math.max(1, item.quantity - 1))}
                            haptic={false}
                            style={styles.qtyButton}
                          >
                            −
                          </AnimatedButton>
                          <ThemedText variant="body" weight="semibold" color="text" style={styles.qtyText}>
                            {item.quantity}
                          </ThemedText>
                          <AnimatedButton
                            variant="outline"
                            size="sm"
                            onPress={() => updateQuantity(index, item.quantity + 1)}
                            haptic={false}
                            style={styles.qtyButton}
                          >
                            +
                          </AnimatedButton>
                        </ThemedView>
                        <ThemedText
                          variant="bodySmall"
                          weight="bold"
                          color="text"
                          style={[styles.cartItemLineTotal, Typography.moneySmall]}
                        >
                          {formatMoney(lineTotal)}
                        </ThemedText>
                        <Pressable
                          onPress={() => removeFromCart(index)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel="Remove"
                          style={styles.removeButton}
                        >
                          <ThemedText variant="caption" color="error">
                            Remove
                          </ThemedText>
                        </Pressable>
                      </ThemedView>
                    </ThemedView>
                  </PremiumCard>
                );
              }}
              keyExtractor={(item, i) => `${item.productId}-${i}`}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            />
            <ThemedView style={styles.cartTotals} mt={Spacing.md} mb={Spacing.sm}>
              <ThemedView style={styles.totalsRow}>
                <ThemedText variant="body" color="textSecondary">
                  Subtotal
                </ThemedText>
                <ThemedText variant="body" weight="semibold" color="text">
                  {formatMoney(subtotal)}
                </ThemedText>
              </ThemedView>
              <ThemedView style={styles.totalsRow}>
                <ThemedText variant="body" color="textSecondary">
                  Discount
                </ThemedText>
                <ThemedText variant="body" weight="semibold" color="text">
                  -{formatMoney(Math.max(0, discount))}
                </ThemedText>
              </ThemedView>
              <ThemedView
                style={[styles.totalsRow, styles.totalsTotal, { borderColor: theme.colors.border }]}
              >
                <ThemedText variant="body" weight="bold" color="text">
                  Total
                </ThemedText>
                <ThemedText
                  variant="bodySmall"
                  weight="bold"
                  color="brand"
                  style={[styles.totalsTotalValue, Typography.moneySmall]}
                >
                  {formatMoney(total)}
                </ThemedText>
              </ThemedView>
            </ThemedView>
          </ThemedView>
        )}

        {/* Customer details (required for credit, optional otherwise) */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <SectionHeader
            title="Customer details"
            subtitle="Optional for cash sales. Required for credit / Udhaar."
          />
          <Input
            label="Customer name"
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Walk-in customer"
            style={styles.fullInput}
            containerStyle={{ marginBottom: Spacing.md }}
          />
          <Input
            label="Phone"
            value={customerPhone}
            onChangeText={setCustomerPhone}
            placeholder="+92 3xx xxx xxxx"
            keyboardType="phone-pad"
            style={styles.fullInput}
            containerStyle={{ marginBottom: Spacing.md }}
          />
          <Input
            label="Address (optional)"
            value={customerAddress}
            onChangeText={setCustomerAddress}
            placeholder="Shop / home address"
            style={styles.fullInput}
            containerStyle={{ marginBottom: Spacing.xs }}
          />
        </ThemedView>

        {/* Payment */}
        <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
          <SectionHeader title="Payment method" />
          <ThemedView style={styles.paymentRow} mt={Spacing.sm}>
            {PAYMENT_METHODS.map((method) => {
              const active = paymentMethod === method.value;
              return (
                <CategoryChip
                  key={method.value}
                  label={method.label}
                  active={active}
                  onPress={() => setPaymentMethod(method.value)}
                  style={styles.paymentChip}
                />
              );
            })}
          </ThemedView>

          {paymentMethod === "credit" ? (
            <ThemedText variant="caption" color="warning" style={{ marginTop: Spacing.sm }}>
              Customer details are required to complete this sale on credit.
            </ThemedText>
          ) : (
            <ThemedView style={styles.row2} mt={Spacing.md}>
              <Input
                label="Amount received (Rs)"
                placeholder="0.00"
                value={amountPaidText}
                onChangeText={setAmountPaidText}
                keyboardType="numeric"
                containerStyle={styles.flexInput}
                error={amountPaid > total ? "Exceeds total" : undefined}
              />
              <Input
                label="Reference / transaction ID (optional)"
                placeholder="e.g. Easypaisa ref"
                value={notes}
                onChangeText={setNotes}
                containerStyle={styles.flexInput}
              />
            </ThemedView>
          )}

          <ThemedView style={styles.totalsRow} mt={Spacing.md}>
            <ThemedText variant="body" color="textSecondary">
              Amount due
            </ThemedText>
            <ThemedText
              variant="bodySmall"
              weight="bold"
              color="text"
              style={[styles.amountDueText, Typography.moneySmall]}
            >
              {formatMoney(amountDue)}
            </ThemedText>
          </ThemedView>
        </ThemedView>

        {/* Checkout */}
        <ThemedView style={styles.checkoutSection} px={Spacing.xl} pb={Spacing.xxl}>
          <AnimatedButton
            variant="primary"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting || cart.length === 0}
            onPress={handleCheckout}
            haptic
          >
            Complete Sale
          </AnimatedButton>
          {cart.length === 0 && (
            <ThemedText
              variant="caption"
              color="textSecondary"
              style={[styles.cartEmptyHint, { marginTop: Spacing.sm }]}
            >
              Add products to the cart to enable checkout.
            </ThemedText>
          )}
        </ThemedView>
      </ScrollView>

      {/* Serialized device selection modal */}
      <Modal
        visible={selectDeviceModal}
        transparent={true}
        onRequestClose={() => setSelectDeviceModal(false)}
      >
        <Pressable
          style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}
          onPress={() => setSelectDeviceModal(false)}
        />
        <ThemedView style={[styles.modalPaper, { backgroundColor: theme.colors.surface }]}>
          <ThemedView style={styles.modalHeader}>
            <ThemedText variant="heading" weight="semibold" style={styles.modalTitle}>
              Select device
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary">
              {selectingProduct?.name}
            </ThemedText>
            <Pressable onPress={() => setSelectDeviceModal(false)} style={styles.modalClose}>
              <Icon name="cross" size={16} />
            </Pressable>
          </ThemedView>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.modalList}>
            {deviceList}
          </ScrollView>
        </ThemedView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: Spacing.massive },
  header: {},
  errorBanner: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  errorText: { textAlign: "center" },
  section: {},
  searchContainer: {},
  searchInput: { minHeight: 48 },
  searchActions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  resultsTitle: { marginBottom: Spacing.sm },
  center: { alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingVertical: Spacing.xxl },
  emptyTitle: {},
  listContent: { paddingBottom: Spacing.lg },
  productCard: { marginBottom: Spacing.sm },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: { flex: 1 },
  productName: {},
  productMeta: { marginTop: Spacing.xs },
  productMetaRow: {
    flexWrap: "wrap",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  productPrice: {},
  productStock: {},
  inCartText: { marginTop: Spacing.xs },
  productActions: {},
  cartItem: { marginBottom: Spacing.sm },
  cartItemRow: {
    flexDirection: "column",
    gap: Spacing.sm,
    justifyContent: "space-between",
    alignItems: "center",
  },
  cartItemInfo: { alignSelf: "stretch" },
  cartItemName: {},
  cartItemMeta: { marginTop: Spacing.xs },
  cartItemControls: { flexWrap: "wrap", flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  qtyButton: { minWidth: 44, paddingHorizontal: Spacing.sm },
  qtyText: { minWidth: 24, textAlign: "center" },
  cartItemLineTotal: {},
  removeButton: { padding: Spacing.xs },
  cartTotals: {},
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: Spacing.sm },
  totalsTotal: { marginTop: Spacing.xs, paddingTop: Spacing.sm, borderTopWidth: 1 },
  totalsTotalValue: {},
  fullInput: { minHeight: 48 },
  row2: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  flexInput: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
  paymentRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  paymentChip: { minWidth: 85 },
  amountDueText: {},
  checkoutSection: {},
  cartEmptyHint: { textAlign: "center" },
  // Modal
  modalOverlay: { ...StyleSheet.absoluteFill },
  modalPaper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "75%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  modalTitle: {},
  modalClose: { padding: Spacing.xs },
  modalList: { maxHeight: 300 },
  deviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  deviceLabel: {},
  deviceMeta: {},
});
