import { ScrollView } from "react-native";
/**
 * Expenses screen — shop operating expenses.
 * Lists expenses with category, date, amount, and a running total.
 * Business logic unchanged; only the UI is upgraded.
 */

import { Pressable, StyleSheet, View } from "react-native";
import { useCallback, useEffect, useState } from "react";

import { AnimatedButton, EmptyState, Icon, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { listExpenses, type Expense, type ExpenseCategory } from "@/db";
import { Spacing, BorderRadius, Typography } from "@/theme/tokens";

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
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddExpense = useCallback(() => {
    hapticsLight();
    router.push("/expense-form");
  }, [router]);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
  }, []);

  const filtered = (expenses ?? []).filter(
    (e) =>
      e.description?.toLowerCase().includes(query.toLowerCase()) ||
      CATEGORY_LABELS[e.category].toLowerCase().includes(query.toLowerCase()),
  );

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title="Expenses"
          subtitle="Shop operating expenses"
          style={[styles.header, { marginBottom: Spacing.md }]}
        />

        <SearchField
          placeholder="Search expenses by category or description…"
          value={query}
          onChangeText={handleSearch}
          containerStyle={[
            styles.searchContainer,
            { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
          ]}
        />

        {/* Total */}
        <ThemedView
          style={[styles.totalCard, { marginHorizontal: Spacing.xl, marginBottom: Spacing.md }]}
          bg="surface"
        >
          <ThemedText variant="caption" color="textMuted" style={styles.totalLabel}>
            Total (filtered)
          </ThemedText>
          <ThemedText
            variant="bodySmall"
            weight="bold"
            color={theme.colors.error}
            style={[styles.totalValue, Typography.moneySmall]}
          >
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
            subtitle={
              query ? "Try adjusting your search" : "Record your first expense to track shop operating costs."
            }
            actionLabel={query ? undefined : "Add Expense"}
            onActionPress={handleAddExpense}
          />
        ) : (
          <View style={styles.listContainer}>
            {filtered.map((expense) => (
              <Pressable
                key={expense.id}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${CATEGORY_LABELS[expense.category]} expense, ${formatMoney(expense.amount)}`}
                style={styles.expenseRow}
              >
                <ThemedView
                  style={[styles.rowContent, { borderColor: theme.colors.surfaceHover }]}
                  bg="surface"
                >
                  <ThemedView style={styles.rowLeft}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                      {CATEGORY_LABELS[expense.category]}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.rowMeta}>
                      {new Date(expense.expenseDate).toLocaleDateString()} •{" "}
                      {expense.description || "No description"}
                    </ThemedText>
                  </ThemedView>
                  <ThemedView style={styles.rowRight}>
                    <ThemedText
                      variant="bodySmall"
                      weight="bold"
                      color={theme.colors.text}
                      style={[styles.rowAmount, Typography.moneySmall]}
                    >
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
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  searchContainer: {},
  totalCard: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  totalLabel: {},
  totalValue: {},
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
  emptyText: { textAlign: "center" },
  listContainer: { paddingHorizontal: Spacing.xl },
  expenseRow: { marginBottom: Spacing.sm },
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
  rowMeta: {},
  rowRight: { maxWidth: "48%", alignItems: "flex-end" },
  rowAmount: {},
  fabContainer: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl },
});
