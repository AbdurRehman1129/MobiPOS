/**
 * Sale receipt screen (Phase 4).
 * Route: /(tabs)/sale/[saleId]
 *
 * Opened from the Sales history list (or post-sale from the Sell tab).
 * Shows the invoice, lets the user print/save the PDF receipt, share it via
 * the system share sheet or WhatsApp, and return to the dashboard.
 * All business logic is unchanged; only the UI is upgraded.
 */

import { Alert, ScrollView, StyleSheet } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  AnimatedButton,
  Badge,
  EmptyState,
  Icon,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { getSale, getCustomerById, getShopSettings, type SaleWithItems } from "@/db";
import {
  buildReceiptHtml,
  printReceiptToFile,
  shareFile,
  shareReceiptViaWhatsApp,
  type ReceiptLayout,
} from "@/lib/receipt";
import { Spacing, Typography } from "@/theme/tokens";

export default function SaleReceiptScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ saleId: string }>();
  const saleId = params.saleId;

  const [sale, setSale] = useState<SaleWithItems | null>(null);
  const [shop, setShop] = useState<{
    shopName: string;
    address: string;
    phone: string;
    whatsappNumber: string;
    warrantyPolicy: string;
    receiptFooter: string;
  } | null>(null);
  const [customer, setCustomer] = useState<{
    name: string;
    phone: string | null;
    address: string | null;
  } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!saleId) {
      setError("Missing invoice");
      return;
    }
    setError(null);
    try {
      const [saleRow, shopRow] = await Promise.all([getSale(saleId), getShopSettings()]);
      setSale(saleRow ?? null);
      setShop(
        shopRow
          ? {
              shopName: shopRow.shopName,
              address: shopRow.address,
              phone: shopRow.phone,
              whatsappNumber: shopRow.whatsappNumber,
              warrantyPolicy: shopRow.warrantyPolicy,
              receiptFooter: shopRow.receiptFooter,
            }
          : null,
      );
      setCustomer(saleRow?.customerId ? await getCustomerById(saleRow.customerId) : null);
      if (!saleRow) {
        setError("Invoice not found");
      }
    } catch {
      setError("Failed to load sale");
    }
  }, [saleId]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const formatDate = (iso: string): string => {
    return new Date(iso).toLocaleString("en-PK", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statusVariant = (status: string) => {
    switch (status) {
      case "paid":
        return "success";
      case "partial":
        return "warning";
      case "credit":
        return "error";
      default:
        return "default";
    }
  };

  const generateAndShare = useCallback(
    async (layout: ReceiptLayout) => {
      if (!sale) return;
      setGenerating(true);
      setError(null);
      try {
        const html = await buildReceiptHtml({ sale, layout });
        const uri = await printReceiptToFile(html);
        await shareFile(uri, { dialogTitle: "Save / print receipt" });
      } catch {
        setError("Receipt could not be generated");
      } finally {
        setGenerating(false);
      }
    },
    [sale],
  );

  const handleShareWhatsApp = useCallback(async () => {
    if (!sale || !shop) return;
    const phone = customer?.phone;
    if (!phone) {
      Alert.alert("No phone number", "This sale has no customer phone number to share the receipt with.");
      return;
    }
    const lines = [
      `*${shop.shopName} — Receipt*`,
      `Invoice: ${sale.invoiceNumber}`,
      `Date: ${formatDate(sale.createdAt)}`,
      customer ? `Customer: ${customer.name}` : "Customer: Walk-in",
      "Items:",
      ...sale.items.map(
        (item) => `• ${item.productName ?? "Item"} × ${item.quantity} — ${formatMoney(item.totalPrice)}`,
      ),
      "",
      `Total: ${formatMoney(sale.total)}`,
      `Payment: ${sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1)}`,
      `Status: ${sale.paymentStatus}`,
      "",
      shop.receiptFooter ?? "Thank you for shopping with us!",
    ];
    try {
      await shareReceiptViaWhatsApp({ phone, text: lines.join("\n") });
    } catch {
      Alert.alert(
        "Could not open WhatsApp",
        "Make sure WhatsApp or WhatsApp Business is installed, or share the PDF instead.",
      );
    }
  }, [sale, shop, customer]);

  if (error) {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ThemedView style={styles.emptyContainer} px={Spacing.xl}>
          <EmptyState icon="warning" title={error} />
          <AnimatedButton
            variant="ghost"
            size="md"
            style={{ marginTop: Spacing.md }}
            onPress={() => router.back()}
            haptic={false}
            accessibilityLabel="Go back"
          >
            Back
          </AnimatedButton>
        </ThemedView>
      </ScrollView>
    );
  }

  if (!sale) {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ThemedView style={styles.center} py={Spacing.xxl}>
          <ThemedText variant="bodySmall" color="textSecondary">
            Loading receipt…
          </ThemedText>
        </ThemedView>
      </ScrollView>
    );
  }

  const customerName = customer?.name ?? "Walk-in customer";

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
        <ThemedView style={styles.headerRow}>
          <ThemedText variant="heading" weight="bold" style={styles.title}>
            Invoice {sale.invoiceNumber}
          </ThemedText>
          <Badge variant={statusVariant(sale.paymentStatus)} style={styles.statusBadge}>
            {sale.paymentStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
          </Badge>
        </ThemedView>
        <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
          {formatDate(sale.createdAt)} &nbsp;•&nbsp; {sale.customerId ? customerName : "Walk-in customer"}
        </ThemedText>
      </ThemedView>

      {/* Customer */}
      <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
        <SectionHeader title="Customer" />
        <PremiumCard bordered padding="md" style={styles.card}>
          <ThemedText variant="body" weight="semibold" color="text" style={styles.cardLine}>
            {customerName}
          </ThemedText>
          {customer?.phone && (
            <ThemedView style={styles.contactRow} mt={Spacing.xs}>
              <Icon name="phone" size={14} color={theme.colors.textMuted} style={styles.contactIcon} />
              <ThemedText variant="body" color="textSecondary" style={styles.cardLine}>
                {customer.phone}
              </ThemedText>
            </ThemedView>
          )}
          {customer?.address && (
            <ThemedView style={styles.contactRow} mt={Spacing.xs}>
              <Icon name="info" size={14} color={theme.colors.textMuted} style={styles.contactIcon} />
              <ThemedText variant="body" color="textSecondary" style={styles.cardLine}>
                {customer.address}
              </ThemedText>
            </ThemedView>
          )}
        </PremiumCard>
      </ThemedView>

      {/* Items */}
      <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
        <SectionHeader title={`Items (${sale.items.length})`} subtitle={formatMoney(sale.subtotal)} />
        {sale.items.map((item) => (
          <ThemedView
            key={item.id}
            style={[styles.itemRow, { borderBottomColor: theme.colors.surfaceHover }]}
          >
            <ThemedView style={styles.itemInfo}>
              <ThemedText
                variant="body"
                weight="semibold"
                color="text"
                style={styles.itemName}
                numberOfLines={1}
              >
                {item.productName ?? "Item"}
              </ThemedText>
              {item.serializedDeviceId && (
                <Badge variant="default" style={styles.serializedBadge}>
                  Serialized device
                </Badge>
              )}
              <ThemedText variant="caption" color="textSecondary" style={styles.itemMeta}>
                {item.quantity} × {formatMoney(item.unitPrice)}
              </ThemedText>
            </ThemedView>
            <ThemedText variant="body" weight="bold" color="text" style={styles.itemTotal}>
              {formatMoney(item.totalPrice)}
            </ThemedText>
          </ThemedView>
        ))}
      </ThemedView>

      {/* Totals */}
      <ThemedView style={styles.totals} px={Spacing.xl} mb={Spacing.md}>
        <ThemedView style={styles.totalsRow}>
          <ThemedText variant="body" color="textSecondary">
            Subtotal
          </ThemedText>
          <ThemedText variant="body" weight="semibold" color="text">
            {formatMoney(sale.subtotal)}
          </ThemedText>
        </ThemedView>
        {sale.discount > 0 && (
          <ThemedView style={styles.totalsRow}>
            <ThemedText variant="body" color="textSecondary">
              Discount
            </ThemedText>
            <ThemedText variant="body" weight="semibold" color="text">
              - {formatMoney(sale.discount)}
            </ThemedText>
          </ThemedView>
        )}
        <ThemedView style={styles.totalsRow}>
          <ThemedText variant="body" color="textSecondary">
            Amount received
          </ThemedText>
          <ThemedText variant="body" weight="semibold" color="text">
            {formatMoney(sale.amountPaid)}
          </ThemedText>
        </ThemedView>
        {sale.amountDue > 0 && (
          <ThemedView style={styles.totalsRow}>
            <ThemedText variant="body" color="textSecondary">
              Amount due
            </ThemedText>
            <ThemedText variant="captionSmall" weight="bold" color="error" style={styles.due}>
              {formatMoney(sale.amountDue)}
            </ThemedText>
          </ThemedView>
        )}
        <ThemedView
          style={[styles.totalsRow, styles.totalsTotal, { borderColor: theme.colors.surfaceHover }]}
        >
          <ThemedText variant="body" weight="bold" color="text">
            Total
          </ThemedText>
          <ThemedText
            variant="bodySmall"
            weight="bold"
            color="brand"
            style={[styles.totalValue, Typography.moneySmall]}
          >
            {formatMoney(sale.total)}
          </ThemedText>
        </ThemedView>
      </ThemedView>

      {/* Payment */}
      <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
        <SectionHeader title="Payment" />
        <PremiumCard bordered padding="md" style={styles.card}>
          <ThemedText variant="body" weight="semibold" color="text" style={styles.cardLine}>
            {formatPaymentMethod(sale.paymentMethod)}
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.cardLine}>
            Invoice {sale.invoiceNumber} • {formatMoney(sale.total)} total
          </ThemedText>
        </PremiumCard>
      </ThemedView>

      {/* Actions */}
      <ThemedView style={styles.section} px={Spacing.xl} mb={Spacing.md}>
        <SectionHeader title="Receipt actions" />
        <ThemedView style={styles.actionRow} mt={Spacing.sm}>
          <AnimatedButton
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("a4")}
            haptic={false}
            accessibilityLabel="Save and share PDF receipt"
          >
            Save & share PDF
          </AnimatedButton>
          <AnimatedButton
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("thermal58")}
            haptic={false}
            accessibilityLabel="Print thermal 58mm receipt"
          >
            Thermal 58mm
          </AnimatedButton>
          <AnimatedButton
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("thermal80")}
            haptic={false}
            accessibilityLabel="Print thermal 80mm receipt"
          >
            Thermal 80mm
          </AnimatedButton>
        </ThemedView>
        <ThemedView style={styles.actionRow} mt={Spacing.sm}>
          <AnimatedButton
            variant="secondary"
            size="md"
            disabled={!customer?.phone || generating}
            loading={generating}
            onPress={handleShareWhatsApp}
            haptic={false}
            accessibilityLabel="Share receipt via WhatsApp"
          >
            Share via WhatsApp
          </AnimatedButton>
        </ThemedView>
        <ThemedView style={styles.actionRow} mt={Spacing.sm}>
          <AnimatedButton
            variant="ghost"
            size="md"
            onPress={() => router.back()}
            haptic={false}
            accessibilityLabel="Go back to sales"
          >
            Back to sales
          </AnimatedButton>
        </ThemedView>
      </ThemedView>

      <ThemedView style={[styles.footer, { borderColor: theme.colors.surfaceHover }]} px={Spacing.xl}>
        <ThemedText variant="captionSmall" color="textSecondary" style={styles.footerLine}>
          Customer receipt — selling prices only. Buying prices are never shown on receipts.
        </ThemedText>
        {shop?.warrantyPolicy && (
          <ThemedText variant="captionSmall" color="textSecondary" style={styles.footerLine}>
            Warranty: {shop.warrantyPolicy}
          </ThemedText>
        )}
        <ThemedText variant="captionSmall" color="textSecondary" style={styles.footerLine}>
          {shop?.receiptFooter ?? "Thank you for shopping with us!"}
        </ThemedText>
      </ThemedView>
    </ScrollView>
  );
}

function formatPaymentMethod(method: string): string {
  const labels: Record<string, string> = {
    cash: "Cash",
    easypaisa: "Easypaisa",
    jazzcash: "JazzCash",
    bank_transfer: "Bank transfer",
    card: "Card",
    credit: "Credit / Udhaar",
  };
  return labels[method] ?? method;
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: Spacing.xxl },
  header: {},
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: {},
  subtitle: { marginTop: Spacing.xs },
  statusBadge: { alignSelf: "flex-start" },
  section: {},
  card: {},
  contactRow: { flexDirection: "row", alignItems: "center" },
  contactIcon: { marginRight: Spacing.sm },
  serializedBadge: { marginTop: Spacing.xs },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  itemInfo: { flex: 1 },
  itemName: { marginRight: Spacing.sm },
  cardLine: {},
  itemMeta: { marginTop: Spacing.xs },
  itemTotal: {},
  totals: {},
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: Spacing.sm },
  totalsTotal: { marginTop: Spacing.xs, paddingTop: Spacing.sm, borderTopWidth: 1 },
  totalValue: {},
  due: {},
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  footer: { marginTop: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: 1, alignItems: "center" },
  footerLine: { textAlign: "center", marginBottom: Spacing.xs },
  emptyContainer: { alignItems: "center", paddingVertical: Spacing.xxl },
  center: { alignItems: "center", justifyContent: "center" },
});
