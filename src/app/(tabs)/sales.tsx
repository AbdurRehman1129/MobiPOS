/**
 * Sales tab — sales history (Phase 4).
 *
 * Lists all invoices, searchable by invoice number or customer, and
 * filterable by payment status (paid / partial / credit). Tap an invoice to
 * open its receipt: print/save PDF, share, WhatsApp, or back to dashboard.
 * All business logic is unchanged; only the UI is upgraded.
 */

import { FlatList, Pressable, StyleSheet } from "react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";

import {
  AnimatedButton,
  Badge,
  CategoryChip,
  EmptyState,
  PremiumCard,
  SectionHeader,
  SearchField,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { hapticsLight } from "@/lib/haptics";
import { formatMoney } from "@/types";
import { listSales, listCustomers, type Sale } from "@/db";

type StatusFilter = "all" | "paid" | "partial" | "credit";

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: "All",
  paid: "Paid",
  partial: "Partial",
  credit: "Credit / Udhaar",
};

export default function SalesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sales, setSales] = useState<Sale[]>([]);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, customers] = await Promise.all([listSales(), listCustomers()]);
      setSales(rows);
      setCustomerNames(Object.fromEntries(customers.map((c) => [c.id, c.name])));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sales.filter((sale) => {
      const byStatus = statusFilter === "all" || sale.paymentStatus === statusFilter;
      const customerName = (customerNames[sale.customerId ?? ""] ?? "").toLowerCase();
      const byQuery =
        !q ||
        sale.invoiceNumber.toLowerCase().includes(q) ||
        customerName.includes(q);
      return byStatus && byQuery;
    });
  }, [sales, query, statusFilter, customerNames]);

  const openSale = (saleId: string) => {
    hapticsLight();
    router.push(`/(tabs)/sale/${saleId}` as never);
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

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader
        title="Sales"
        subtitle="Invoices and receipts"
        style={styles.header}
      />

      {/* Search + filters */}
      <ThemedView style={styles.section} px={20} mb={12}>
        <SearchField
          label="Search invoice or customer"
          placeholder="INV-2027… or customer name"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery("")}
          containerStyle={styles.searchContainer}
        />
        <ThemedView style={styles.filterRow} mt={12}>
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <CategoryChip
              key={key}
              label={label}
              active={statusFilter === key}
              onPress={() => setStatusFilter(key as StatusFilter)}
            />
          ))}
        </ThemedView>
      </ThemedView>

      {/* Empty / loading / list */}
      {loading ? (
        <ThemedView style={styles.center} py={44}>
          <ThemedText variant="bodySmall" color="textSecondary">Loading sales…</ThemedText>
        </ThemedView>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🧾"
          title="No sales yet"
          subtitle="Complete a sale on the Sell tab to see invoices here."
          actionLabel="Go to Sell"
          onActionPress={() => router.push("/(tabs)/sell")}
          style={styles.emptyState}
        />
      ) : (
        <FlatList
          data={filtered}
          renderItem={({ item }) => {
            const customerName = customerNames[item.customerId ?? ""] ?? null;
            const due = item.amountDue > 0;
            return (
              <Pressable key={item.id} onPress={() => openSale(item.id)} style={styles.rowPressable}>
                <PremiumCard bordered padding="md" style={styles.row}>
                  <ThemedView style={styles.rowBody}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.invoiceNo} numberOfLines={1}>
                      {item.invoiceNumber}
                    </ThemedText>
                    <ThemedView style={styles.rowMeta}>
                      <ThemedText
                        variant="caption"
                        color="textSecondary"
                        style={styles.metaText}
                        numberOfLines={1}
                      >
                        {customerName ? `Customer: ${customerName}` : "Walk-in customer"}
                      </ThemedText>
                      <ThemedText variant="caption" color="textSecondary" style={styles.metaText}>
                        {new Date(item.createdAt).toLocaleString("en-PK", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </ThemedText>
                    </ThemedView>
                  </ThemedView>
                  <ThemedView style={styles.rowSide}>
                    <ThemedText variant="body" weight="bold" color="text" style={styles.total}>
                      {formatMoney(item.total)}
                    </ThemedText>
                    {due && (
                      <ThemedText variant="caption" color="error" style={styles.due}>
                        Due {formatMoney(item.amountDue)}
                      </ThemedText>
                    )}
                    <Badge variant={statusVariant(item.paymentStatus)} style={styles.statusBadge}>
                      {item.paymentStatus.charAt(0).toUpperCase() + item.paymentStatus.slice(1)}
                    </Badge>
                  </ThemedView>
                </PremiumCard>
              </Pressable>
            );
          }}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 12 },
  section: {},
  searchContainer: { marginBottom: 12 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  center: { alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingVertical: 32 },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  rowPressable: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 20,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowBody: { flex: 1 },
  invoiceNo: { fontSize: 15, fontWeight: "700" },
  rowMeta: { marginTop: 2 },
  metaText: { fontSize: 12 },
  rowSide: { alignItems: "flex-end", minWidth: 140 },
  total: { fontSize: 15, fontWeight: "800" },
  due: { marginTop: 4, fontSize: 11 },
  statusBadge: { marginLeft: 8, marginTop: 2 },
});
