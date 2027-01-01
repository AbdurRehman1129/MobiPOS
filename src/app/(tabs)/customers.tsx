/**
 * Customers screen — Khata / Udhaar ledger.
 * Lists all customers with outstanding balances and quick actions.
 */

import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AnimatedButton,
  EmptyState,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import {
  createCustomer,
  listCustomers,
  searchCustomers,
  type Customer,
} from "@/db";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

export default function CustomersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[] | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = query ? await searchCustomers(query) : await listCustomers();
        if (!cancelled) setCustomers(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [query]);

  async function handleAddCustomer() {
    hapticsLight();
    router.push("/customer-form");
  }

  async function handleViewCustomer(customer: Customer) {
    hapticsLight();
    router.push(`/customer/${customer.id}`);
  }

  async function handleSearch(value: string) {
    setQuery(value);
  }

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Customers" subtitle="Khata / Udhaar ledger" style={styles.header} />

      <SearchField
        placeholder="Search customers by name or phone…"
        value={query}
        onChangeText={handleSearch}
        containerStyle={styles.searchContainer}
      />

      {loading || customers === undefined ? (
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading customers…
          </ThemedText>
        </ThemedView>
      ) : customers.length === 0 ? (
        <EmptyState
          title={query ? "No customers found" : "No customers yet"}
          subtitle={query
            ? "Try adjusting your search"
            : "Add your first customer to start tracking Khata / Udhaar."}
          actionLabel={query ? undefined : "Add Customer"}
          onActionPress={handleAddCustomer}
        />
      ) : (
        <View style={styles.listContainer}>
          {customers.map((customer) => {
            const balance = customer.outstandingBalance;
            return (
              <Pressable
                key={customer.id}
                onPress={() => handleViewCustomer(customer)}
                style={styles.customerRow}
              >
                <ThemedView style={styles.rowContent} bg="surface">
                  <ThemedView style={styles.rowLeft}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                      {customer.name}
                    </ThemedText>
                    {customer.phone ? (
                      <ThemedText variant="caption" color="textSecondary" style={styles.rowPhone}>
                        {customer.phone}
                      </ThemedText>
                    ) : null}
                  </ThemedView>
                  <ThemedView style={styles.rowRight}>
                    <ThemedText
                      variant="body"
                      weight="bold"
                      color={balance > 0 ? theme.colors.error : theme.colors.textSecondary}
                      style={[styles.rowBalance, balance > 0 ? styles.balanceDue : styles.balanceClear]}
                    >
                      {balance > 0 ? formatMoney(balance) : "—"}
                    </ThemedText>
                    <ThemedText variant="captionSmall" color="textMuted" style={styles.rowBalanceLabel}>
                      {balance > 0 ? "Due" : "Clear"}
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.fabContainer}>
        <AnimatedButton variant="primary" size="lg" onPress={handleAddCustomer} haptic>
          + Add Customer
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 12 },
  searchContainer: { marginHorizontal: 20, marginBottom: 12 },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
  listContainer: { paddingHorizontal: 20 },
  customerRow: { marginBottom: 8 },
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
  rowPhone: { fontSize: 13 },
  rowRight: { alignItems: "flex-end" },
  rowBalance: { fontSize: 16 },
  rowBalanceLabel: { fontSize: 10, marginTop: 2 },
  balanceDue: { marginTop: 2 },
  balanceClear: { marginTop: 2 },
  fabContainer: { marginHorizontal: 20, marginBottom: 30 },
});
