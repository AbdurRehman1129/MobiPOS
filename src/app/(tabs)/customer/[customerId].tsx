import { ScrollView } from "react-native";
/**
 * Customer detail — Khata / Udhaar ledger.
 * Shows customer info, outstanding balance, and recent purchases.
 * Business logic unchanged; only the UI is upgraded.
 */

import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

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
import { getCustomerById, listSales } from "@/db";
import { useCallback, useEffect, useState } from "react";
import { Spacing, BorderRadius, Typography } from "@/theme/tokens";

export default function CustomerDetailScreen({ params }: { params: { customerId: string } }) {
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
        const [cust, saleList] = await Promise.all([getCustomerById(customerId), listSales(customerId)]);
        if (!cancelled) {
          setCustomer(cust);
          setSales(saleList);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  const handleRecordPayment = useCallback(() => {
    router.push("/customer-form"); // placeholder — payment recording UI in next iteration
  }, [router]);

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
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader title="Customer Ledger" subtitle={customer.name} style={styles.header} />

        {/* Customer info card */}
        <PremiumCard
          bordered
          padding="md"
          style={[styles.infoCard, { marginHorizontal: Spacing.xl, marginBottom: Spacing.md }]}
        >
          <ThemedView style={styles.infoRow}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.infoLabel}>
              Customer
            </ThemedText>
            <ThemedText variant="body" weight="bold" color="text" style={styles.infoName}>
              {customer.name}
            </ThemedText>
          </ThemedView>
          {customer.phone ? (
            <ThemedView style={styles.infoRow} mt={Spacing.xs}>
              <Icon name="phone" size={14} color={theme.colors.textMuted} />
              <ThemedText variant="caption" color="textSecondary" style={styles.infoPhone}>
                {customer.phone}
              </ThemedText>
            </ThemedView>
          ) : null}
          {customer.address ? (
            <ThemedView style={styles.infoRow} mt={Spacing.xs}>
              <Icon name="info" size={14} color={theme.colors.textMuted} />
              <ThemedText variant="caption" color="textSecondary" style={styles.infoPhone}>
                {customer.address}
              </ThemedText>
            </ThemedView>
          ) : null}
        </PremiumCard>

        {/* Balance summary */}
        <View style={[styles.balanceRow, { marginHorizontal: Spacing.xl, marginBottom: Spacing.md }]}>
          <ThemedView style={[styles.balanceBox, { borderRightColor: theme.colors.border }]}>
            <ThemedText variant="caption" color="textMuted" style={styles.balanceLabel}>
              Total Due
            </ThemedText>
            <ThemedText
              variant="caption"
              weight="bold"
              color={theme.colors.error}
              style={[styles.balanceValue, Typography.moneySmall]}
            >
              {formatMoney(totalDue)}
            </ThemedText>
          </ThemedView>
          <ThemedView style={styles.balanceBox}>
            <ThemedText variant="caption" color="textMuted" style={styles.balanceLabel}>
              Total Paid
            </ThemedText>
            <ThemedText
              variant="caption"
              weight="bold"
              color={theme.colors.success}
              style={[styles.balanceValue, Typography.moneySmall]}
            >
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
              <ThemedView
                key={sale.id}
                style={[styles.saleRow, { borderColor: theme.colors.border }]}
                bg="surface"
              >
                <ThemedView style={styles.saleLeft}>
                  <ThemedText variant="caption" color="textSecondary" style={styles.saleInvoice}>
                    INV #{sale.invoiceNumber}
                  </ThemedText>
                  <ThemedText variant="body" color="text" style={styles.saleDate}>
                    {new Date(sale.createdAt).toLocaleDateString()}
                  </ThemedText>
                </ThemedView>
                <ThemedView style={styles.saleRight}>
                  <ThemedText
                    variant="body"
                    weight="bold"
                    color={theme.colors.text}
                    style={styles.saleAmount}
                  >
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

        <View style={[styles.actionContainer, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}>
          <AnimatedButton variant="outline" size="lg" onPress={handleRecordPayment} haptic={false}>
            Record Payment
          </AnimatedButton>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  infoCard: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  infoRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  infoLabel: {},
  infoName: {},
  infoPhone: {},
  balanceRow: { flexDirection: "row" },
  balanceBox: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  balanceLabel: {},
  balanceValue: {},
  sectionHeader: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  listContainer: { paddingHorizontal: Spacing.xl },
  saleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  saleLeft: { flex: 1 },
  saleInvoice: {},
  saleDate: {},
  saleRight: { alignItems: "flex-end" },
  saleAmount: {},
  saleBadge: {},
  actionContainer: {},
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
  emptyText: { textAlign: "center" },
});
