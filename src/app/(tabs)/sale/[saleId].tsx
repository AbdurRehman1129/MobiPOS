/**
 * Sale receipt screen (Phase 4).
 * Route: /(tabs)/sale/[saleId]
 *
 * Opened from the Sales history list (or post-sale from the Sell tab).
 * Shows the invoice, lets the user print/save the PDF receipt, share it via
 * the system share sheet or WhatsApp, and return to the dashboard.
 */

import { Alert, ScrollView, StyleSheet } from "react-native";

import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { Button } from "@/components/ui/button";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";

import { formatMoney } from "@/types";
import { getSale, getCustomerById, getShopSettings, type SaleWithItems } from "@/db";
import {
  buildReceiptHtml,
  printReceiptToFile,
  shareFile,
  shareReceiptViaWhatsApp,
  type ReceiptLayout,
} from "@/lib/receipt";

export default function SaleReceiptScreen() {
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
          : null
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
    [sale]
  );

  const handleShareWhatsApp = useCallback(async () => {
    if (!sale || !shop) return;
    const phone = customer?.phone;
    if (!phone) {
      Alert.alert("No phone number", "This sale has no customer phone number to share the receipt with.");
      return;
    }
    const lines = [
      `*${escapeMarkdown(shop.shopName)} — Receipt*`,
      `Invoice: ${sale.invoiceNumber}`,
      `Date: ${formatDate(sale.createdAt)}`,
      customer ? `Customer: ${escapeMarkdown(customer.name)}` : "Customer: Walk-in",
      "Items:",
      ...sale.items.map((item) => `• ${escapeMarkdown(item.productName ?? "Item")} × ${item.quantity} — ${formatMoney(item.totalPrice)}`),
      "",
      `Total: ${formatMoney(sale.total)}`,
      `Payment: ${sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1)}`,
      `Status: ${sale.paymentStatus}`,
      "",
      escapeMarkdown(shop.receiptFooter ?? "Thank you for shopping with us!"),
    ];
    try {
      await shareReceiptViaWhatsApp({ phone, text: lines.join("\n") });
    } catch {
      Alert.alert("Could not open WhatsApp", "Make sure WhatsApp or WhatsApp Business is installed, or share the PDF instead.");
    }
  }, [sale, shop, customer]);

  if (error) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ThemedView style={styles.header} px={20} py={24}>
          <ThemedText variant="heading" weight="bold">Receipt</ThemedText>
        </ThemedView>
        <ThemedView style={styles.empty} px={20}>
          <ThemedText variant="body" style={styles.emptyIcon}>
            ⚠️
          </ThemedText>
          <ThemedText variant="body" weight="semibold" style={styles.emptyTitle}>
            {error}
          </ThemedText>
        </ThemedView>
        <ThemedView style={styles.actionRow} px={20}>
          <Button variant="primary" size="md" onPress={() => router.back()}>
            Back
          </Button>
        </ThemedView>
      </ScrollView>
    );
  }

  if (!sale) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ThemedView style={styles.center} py={44}>
          <ThemedText variant="bodySmall">Loading receipt…</ThemedText>
        </ThemedView>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {/* Header */}
      <ThemedView style={styles.header} px={20} py={20}>
        <ThemedView style={styles.headerRow}>
          <ThemedText variant="heading" weight="bold" style={styles.title}>
            Invoice {sale.invoiceNumber}
          </ThemedText>
          <ThemedText
            variant="caption"
            weight="medium"
            style={[styles.statusChip, { color: statusColor(sale.paymentStatus) }]}
          >
            {sale.paymentStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
          </ThemedText>
        </ThemedView>
        <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
          {formatDate(sale.createdAt)} &nbsp;•&nbsp; {sale.customerId ? customer?.name ?? "Customer" : "Walk-in customer"}
        </ThemedText>
      </ThemedView>

      {/* Customer */}
      <ThemedView style={styles.section} px={20} mb={12}>
        <ThemedText variant="caption" color="textSecondary" style={styles.sectionLabel}>
          Customer
        </ThemedText>
        <ThemedView style={styles.card}>
          <ThemedText variant="body" weight="semibold" style={styles.cardLine}>
            {customer?.name ?? "Walk-in customer"}
          </ThemedText>
          {customer?.phone && (
            <ThemedText variant="body" color="textSecondary" style={styles.cardLine}>
              📞 {customer.phone}
            </ThemedText>
          )}
          {customer?.address && (
            <ThemedText variant="body" color="textSecondary" style={styles.cardLine}>
              📍 {customer.address}
            </ThemedText>
          )}
        </ThemedView>
      </ThemedView>

      {/* Items */}
      <ThemedView style={styles.section} px={20} mb={12}>
        <ThemedView style={styles.sectionHeader}>
          <ThemedText variant="caption" color="textSecondary" style={styles.sectionLabel}>
            Items ({sale.items.length})
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.sectionLabel}>
            {formatMoney(sale.subtotal)}
          </ThemedText>
        </ThemedView>
        {sale.items.map((item) => (
          <ThemedView key={item.id} style={styles.itemRow}>
            <ThemedView style={styles.itemInfo}>
              <ThemedText variant="body" weight="semibold" style={styles.itemName} numberOfLines={1}>
                {item.productName ?? "Item"}
              </ThemedText>
              {item.serializedDeviceId && (
                <ThemedText variant="caption" color="#0F766E" style={styles.itemSerial}>
                  Serialized device
                </ThemedText>
              )}
              <ThemedText variant="caption" color="textSecondary" style={styles.itemMeta}>
                {item.quantity} × {formatMoney(item.unitPrice)}
              </ThemedText>
            </ThemedView>
            <ThemedText variant="body" weight="semibold" style={styles.itemTotal}>
              {formatMoney(item.totalPrice)}
            </ThemedText>
          </ThemedView>
        ))}
      </ThemedView>

      {/* Totals */}
      <ThemedView style={styles.totals} px={20} mb={12}>
        <ThemedView style={styles.totalsRow}>
          <ThemedText variant="body" color="textSecondary">Subtotal</ThemedText>
          <ThemedText variant="body" weight="semibold">{formatMoney(sale.subtotal)}</ThemedText>
        </ThemedView>
        {sale.discount > 0 && (
          <ThemedView style={styles.totalsRow}>
            <ThemedText variant="body" color="textSecondary">Discount</ThemedText>
            <ThemedText variant="body" weight="semibold">- {formatMoney(sale.discount)}</ThemedText>
          </ThemedView>
        )}
        <ThemedView style={styles.totalsRow}>
          <ThemedText variant="body" color="textSecondary">Amount received</ThemedText>
          <ThemedText variant="body" weight="semibold">{formatMoney(sale.amountPaid)}</ThemedText>
        </ThemedView>
        {sale.amountDue > 0 && (
          <ThemedView style={styles.totalsRow}>
            <ThemedText variant="body" color="textSecondary">Amount due</ThemedText>
            <ThemedText variant="body" weight="semibold" style={styles.due}>
              {formatMoney(sale.amountDue)}
            </ThemedText>
          </ThemedView>
        )}
        <ThemedView style={[styles.totalsRow, styles.totalsTotal]}>
          <ThemedText variant="body" weight="bold">Total</ThemedText>
          <ThemedText variant="body" weight="bold" style={styles.totalValue}>
            {formatMoney(sale.total)}
          </ThemedText>
        </ThemedView>
      </ThemedView>

      {/* Payment */}
      <ThemedView style={styles.section} px={20} mb={12}>
        <ThemedText variant="caption" color="textSecondary" style={styles.sectionLabel}>
          Payment
        </ThemedText>
        <ThemedView style={styles.card}>
          <ThemedText variant="body" weight="semibold" style={styles.cardLine}>
            {formatPaymentMethod(sale.paymentMethod)}
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.cardLine}>
            Invoice {sale.invoiceNumber} • {formatMoney(sale.total)} total
          </ThemedText>
        </ThemedView>
      </ThemedView>

      {/* Actions */}
      <ThemedView style={styles.section} px={20} mb={12}>
        <ThemedText variant="caption" color="textSecondary" style={styles.sectionLabel}>
          Receipt actions
        </ThemedText>
        <ThemedView style={styles.actionRow} mt={8}>
          <Button
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("a4")}
            style={styles.actionButton}
          >
            Save &amp; share PDF
          </Button>
          <Button
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("thermal58")}
            style={styles.actionButton}
          >
            Thermal 58mm
          </Button>
          <Button
            variant="outline"
            size="md"
            loading={generating}
            disabled={generating}
            onPress={() => generateAndShare("thermal80")}
            style={styles.actionButton}
          >
            Thermal 80mm
          </Button>
        </ThemedView>
        <ThemedView style={styles.actionRow} mt={8}>
          <Button
            variant="secondary"
            size="md"
            disabled={!customer?.phone}
            onPress={handleShareWhatsApp}
            style={styles.actionButton}
          >
            Share via WhatsApp
          </Button>
        </ThemedView>
        <ThemedView style={styles.actionRow} mt={8}>
          <Button variant="ghost" size="md" onPress={() => router.back()}>
            Back to sales
          </Button>
        </ThemedView>
      </ThemedView>

      <ThemedView style={styles.footer} px={20}>
        <ThemedText variant="caption" color="textSecondary" style={styles.footerLine}>
          Customer receipt — selling prices only. Buying prices are never shown on receipts.
        </ThemedText>
        {shop?.warrantyPolicy && (
          <ThemedText variant="caption" color="textSecondary" style={styles.footerLine}>
            Warranty: {shop.warrantyPolicy}
          </ThemedText>
        )}
        <ThemedText variant="caption" color="textSecondary" style={styles.footerLine}>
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

function statusColor(status: string): string {
  switch (status) {
    case "paid":
      return "#10B981";
    case "partial":
      return "#B45309";
    case "credit":
      return "#DC2626";
    default:
      return "#64748B";
  }
}

/** Light markdown escaping for WhatsApp message text. */
function escapeMarkdown(value: string): string {
  return value.replace(/[*_`[\]]/g, "\\$&");
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 30 },
  header: {},
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 19, fontWeight: "800" },
  subtitle: { marginTop: 4 },
  statusChip: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, alignSelf: "flex-start" },
  section: {},
  sectionLabel: { fontSize: 11, marginBottom: 6 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  card: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 10, padding: 12 },
  cardLine: { fontSize: 14, marginBottom: 2 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: "700" },
  itemSerial: { marginTop: 2 },
  itemMeta: { marginTop: 1 },
  itemTotal: { fontSize: 14, fontWeight: "800" },
  totals: {},
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 5 },
  totalsTotal: { marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderColor: "#E2E8F0" },
  totalValue: { fontSize: 17, fontWeight: "800" },
  due: { color: "#DC2626" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionButton: { flex: 1, minWidth: 130 },
  footer: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderColor: "#E2E8F0", alignItems: "center" },
  footerLine: { textAlign: "center", marginBottom: 3, fontSize: 11 },
  empty: { alignItems: "center", paddingVertical: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "700", marginBottom: 6 },
  center: { alignItems: "center", justifyContent: "center" },
});
