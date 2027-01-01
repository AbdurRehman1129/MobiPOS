import { ScrollView } from "react-native";
/**
 * Customers screen — Khata / Udhaar ledger.
 * Lists all customers with outstanding balances and quick actions.
 * All business logic is unchanged; only the UI is upgraded.
 */

import { Pressable, StyleSheet } from "react-native";

import { AnimatedButton, EmptyState, Icon, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { createCustomer, listCustomers, searchCustomers, type Customer } from "@/db";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Spacing, BorderRadius, Typography } from "@/theme/tokens";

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
    return () => {
      cancelled = true;
    };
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
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title="Customers"
          subtitle="Khata / Udhaar ledger"
          style={[styles.header, { marginBottom: Spacing.md }]}
        />

        <SearchField
          placeholder="Search customers by name or phone…"
          value={query}
          onChangeText={handleSearch}
          containerStyle={[
            styles.searchContainer,
            { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
          ]}
        />

        {loading || customers === undefined ? (
          <ThemedView style={styles.emptyContainer} bg="surface">
            <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
              Loading customers…
            </ThemedText>
          </ThemedView>
        ) : customers.length === 0 ? (
          <EmptyState
            icon="phone"
            title={query ? "No customers found" : "No customers yet"}
            subtitle={
              query
                ? "Try adjusting your search"
                : "Add your first customer to start tracking Khata / Udhaar."
            }
            actionLabel={query ? undefined : "Add Customer"}
            onActionPress={handleAddCustomer}
          />
        ) : (
          <ThemedView style={[styles.listContainer, { paddingHorizontal: Spacing.xl }]}>
            {customers.map((customer) => {
              const balance = customer.outstandingBalance;
              return (
                <Pressable
                  key={customer.id}
                  onPress={() => handleViewCustomer(customer)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Customer ${customer.name}${balance > 0 ? ", balance due " + formatMoney(balance) : ""}`}
                  style={styles.customerRow}
                >
                  <ThemedView
                    style={[styles.rowContent, { borderColor: theme.colors.surfaceHover }]}
                    bg="surface"
                  >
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
                        variant="bodySmall"
                        weight="bold"
                        color={balance > 0 ? theme.colors.error : theme.colors.textSecondary}
                        style={[
                          styles.rowBalance,
                          Typography.moneySmall,
                          balance > 0 ? styles.balanceDue : styles.balanceClear,
                        ]}
                      >
                        {balance > 0 ? formatMoney(balance) : "—"}
                      </ThemedText>
                      <ThemedText variant="captionSmall" color="textMuted" style={styles.rowBalanceLabel}>
                        {balance > 0 ? "Due" : "Clear"}
                      </ThemedText>
                    </ThemedView>
                    <Icon
                      name="chevronRight"
                      size={16}
                      color={theme.colors.textMuted}
                      style={styles.rowChevron}
                    />
                  </ThemedView>
                </Pressable>
              );
            })}
          </ThemedView>
        )}

        <ThemedView
          style={[styles.fabContainer, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}
        >
          <AnimatedButton variant="primary" size="lg" onPress={handleAddCustomer} haptic>
            + Add Customer
          </AnimatedButton>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  searchContainer: {},
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
  emptyText: { textAlign: "center" },
  listContainer: {},
  customerRow: { marginBottom: Spacing.sm },
  rowContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  rowLeft: { flex: 1 },
  rowName: {},
  rowPhone: {},
  rowRight: { maxWidth: "48%", alignItems: "flex-end" },
  rowBalance: {},
  rowBalanceLabel: {},
  balanceDue: { marginTop: Spacing.xs },
  balanceClear: { marginTop: Spacing.xs },
  rowChevron: {},
  fabContainer: {},
});
