/**
 * Expenses screen — shop operating expenses.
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
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { listExpenses, type Expense, type ExpenseCategory } from "@/db";

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  rent: "Rent",
  electricity: "Electricity",
  salaries: "Salaries",
  transport: "Transport",
  repairs: "Repairs",
  packaging: "Packaging",
  misc: "Misc",
};

export default function ExpensesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [expenses, setExpenses] = useState<Expense[] | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await listExpenses();
        if (!cancelled) setExpenses(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function handleAddExpense() {
    hapticsLight();
    router.push("/expense-form");
  }

  async function handleSearch(value: string) {
    setQuery(value);
  }

  const filtered = (expenses ?? []).filter((e) =>
    e.description?.toLowerCase().includes(query.toLowerCase()) ||
    CATEGORY_LABELS[e.category].toLowerCase().includes(query.toLowerCase())
  );

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Expenses" subtitle="Shop operating expenses" style={styles.header} />

      <SearchField
        placeholder="Search expenses by category or description…"
        value={query}
        onChangeText={handleSearch}
        containerStyle={styles.searchContainer}
      />

      {/* Total */}
      <ThemedView style={styles.totalCard} bg="surface">
        <ThemedText variant="caption" color="textMuted" style={styles.totalLabel}>
          Total (filtered)
        </ThemedText>
        <ThemedText variant="body" weight="bold" color={theme.colors.error} style={styles.totalValue}>
          {formatMoney(total)}
        </ThemedText>
      </ThemedView>

      {loading || expenses === undefined ? (
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading expenses…
          </ThemedText>
        </ThemedView>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? "No expenses found" : "No expenses yet"}
          subtitle={query
            ? "Try adjusting your search"
            : "Record your first expense to track shop operating costs."}
          actionLabel={query ? undefined : "Add Expense"}
          onActionPress={handleAddExpense}
        />
      ) : (
        <View style={styles.listContainer}>
          {filtered.map((expense) => (
            <Pressable key={expense.id} style={styles.expenseRow}>
              <ThemedView style={styles.rowContent} bg="surface">
                <ThemedView style={styles.rowLeft}>
                  <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                    {CATEGORY_LABELS[expense.category]}
                  </ThemedText>
                  <ThemedText variant="caption" color="textSecondary" style={styles.rowMeta}>
                    {new Date(expense.expenseDate).toLocaleDateString()} •
                    {expense.description || "No description"}
                  </ThemedText>
                </ThemedView>
                <ThemedView style={styles.rowRight}>
                  <ThemedText variant="body" weight="bold" color={theme.colors.text} style={styles.rowAmount}>
                    -{formatMoney(expense.amount)}
                  </ThemedText>
                </ThemedView>
              </ThemedView>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.fabContainer}>
        <AnimatedButton variant="primary" size="lg" onPress={handleAddExpense} haptic>
          + Add Expense
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 12 },
  searchContainer: { marginHorizontal: 20, marginBottom: 12 },
  totalCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 12, textTransform: "uppercase" },
  totalValue: { fontSize: 20 },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
  listContainer: { paddingHorizontal: 20 },
  expenseRow: { marginBottom: 8 },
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
  rowMeta: { fontSize: 13 },
  rowRight: { alignItems: "flex-end" },
  rowAmount: { fontSize: 16 },
  fabContainer: { marginHorizontal: 20, marginBottom: 30 },
});
