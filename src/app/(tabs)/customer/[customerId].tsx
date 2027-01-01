/**
 * Customer detail — Khata / Udhaar ledger.
 * Shows customer info, outstanding balance, and recent purchases.
 */

import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import {
  AnimatedButton,
  Badge,
  EmptyState,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { getCustomerById, listSales } from "@/db";
import { useEffect, useState } from "react";

export default function CustomerDetailScreen({
  params,
}: {
  params: { customerId: string };
}) {
  const theme = useTheme();
  const router = useRouter();
  const customerId = params.customerId;

  const [customer, setCustomer] = useState<any>(null);
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [cust, saleList] = await Promise.all([
          getCustomerById(customerId),
          listSales(customerId),
        ]);
        if (!cancelled) {
          setCustomer(cust);
          setSales(saleList);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [customerId]);

  async function handleRecordPayment() {
    hapticsLight();
    router.push("/customer-form"); // placeholder — payment recording UI in next iteration
  }

  if (loading || !customer) {
    return (
      <ThemedView style={styles.container} flex={1} bg="background">
        <SectionHeader title="Customer Ledger" style={styles.header} />
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading customer…
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  const totalDue = sales.reduce((sum, s) => sum + (s.amountDue || 0), 0);
  const totalPaid = sales.reduce((sum, s) => sum + (s.amountPaid || 0), 0);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Customer Ledger" subtitle={customer.name} style={styles.header} />

      {/* Customer info card */}
      <ThemedView style={styles.infoCard} bg="surface">
        <ThemedText variant="body" weight="semibold" color="text" style={styles.infoLabel}>
          Customer
        </ThemedText>
        <ThemedText variant="body" weight="bold" color="text" style={styles.infoName}>
          {customer.name}
        </ThemedText>
        {customer.phone ? (
          <ThemedText variant="caption" color="textSecondary" style={styles.infoPhone}>
            📞 {customer.phone}
          </ThemedText>
        ) : null}
        {customer.address ? (
          <ThemedText variant="caption" color="textSecondary" style={styles.infoPhone}>
            📍 {customer.address}
          </ThemedText>
        ) : null}
      </ThemedView>

      {/* Balance summary */}
      <View style={styles.balanceRow}>
        <ThemedView style={[styles.balanceBox, { borderRightColor: theme.colors.borderLight }]}>
          <ThemedText variant="caption" color="textMuted" style={styles.balanceLabel}>
            Total Due
          </ThemedText>
          <ThemedText variant="caption" weight="bold" color={theme.colors.error} style={[styles.balanceValue, styles.moneyText]}>
            {formatMoney(totalDue)}
          </ThemedText>
        </ThemedView>
        <ThemedView style={styles.balanceBox}>
          <ThemedText variant="caption" color="textMuted" style={styles.balanceLabel}>
            Total Paid
          </ThemedText>
          <ThemedText variant="caption" weight="bold" color={theme.colors.success} style={styles.balanceValue}>
            {formatMoney(totalPaid)}
          </ThemedText>
        </ThemedView>
      </View>

      <SectionHeader title="Recent Purchases" style={styles.sectionHeader} />

      {sales.length === 0 ? (
        <EmptyState title="No purchases yet" subtitle="This customer has no purchase history." />
      ) : (
        <View style={styles.listContainer}>
          {sales.map((sale) => (
            <ThemedView key={sale.id} style={styles.saleRow} bg="surface">
              <ThemedView style={styles.saleLeft}>
                <ThemedText variant="caption" color="textSecondary" style={styles.saleInvoice}>
                  INV #{sale.invoiceNumber}
                </ThemedText>
                <ThemedText variant="body" color="text" style={styles.saleDate}>
                  {new Date(sale.createdAt).toLocaleDateString()}
                </ThemedText>
              </ThemedView>
              <ThemedView style={styles.saleRight}>
                <ThemedText variant="body" weight="bold" color={theme.colors.text} style={styles.saleAmount}>
                  {formatMoney(sale.total)}
                </ThemedText>
                <Badge
                  variant={
                    sale.paymentStatus === "paid"
                      ? "success"
                      : sale.paymentStatus === "partial"
                        ? "warning"
                        : "error"
                  }
                  style={styles.saleBadge}
                >
                  {sale.paymentStatus}
                </Badge>
              </ThemedView>
            </ThemedView>
          ))}
        </View>
      )}

      <View style={styles.actionContainer}>
        <AnimatedButton variant="outline" size="lg" onPress={handleRecordPayment} haptic={false}>
          Record Payment
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 16 },
  infoCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  infoLabel: { fontSize: 12, textTransform: "uppercase", marginBottom: 6 },
  infoName: { fontSize: 18, marginBottom: 4 },
  infoPhone: { fontSize: 13, marginBottom: 2 },
  balanceRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 16,
  },
  balanceBox: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  balanceLabel: { fontSize: 11, textTransform: "uppercase", marginBottom: 4 },
  balanceValue: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  moneyText: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  sectionHeader: { marginHorizontal: 20, marginBottom: 10 },
  listContainer: { paddingHorizontal: 20 },
  saleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  saleLeft: { flex: 1 },
  saleInvoice: { fontSize: 11, marginBottom: 2 },
  saleDate: { fontSize: 13 },
  saleRight: { alignItems: "flex-end" },
  saleAmount: { fontSize: 15, marginBottom: 4 },
  saleBadge: {},
  actionContainer: { marginHorizontal: 20, marginBottom: 30 },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
});
