import { ScrollView } from "react-native";
/**
 * Expense form — record a shop operating expense.
 * Business logic unchanged; only the UI is upgraded.
 */

import { StyleSheet, View } from "react-native";
import { useCallback, useState } from "react";

import {
  AnimatedButton,
  CategoryChip,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { createExpense, type ExpenseCategory } from "@/db";
import { Spacing, BorderRadius } from "@/theme/tokens";

const CATEGORIES: ExpenseCategory[] = [
  "rent",
  "electricity",
  "salaries",
  "transport",
  "repairs",
  "packaging",
  "misc",
];

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  rent: "Rent",
  electricity: "Electricity",
  salaries: "Salaries",
  transport: "Transport",
  repairs: "Repairs",
  packaging: "Packaging",
  misc: "Misc",
};

export default function ExpenseFormScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [category, setCategory] = useState<ExpenseCategory>("misc");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const handleSave = useCallback(async () => {
    if (!amount.trim()) return;
    const amt = parseInt(amount, 10);
    if (!Number.isInteger(amt) || amt <= 0) return;
    setSaving(true);
    try {
      const actor = { userId: user!.id, role: user!.role };
      await createExpense(actor, {
        category,
        amount: amt,
        description: description.trim() || null,
        expenseDate: expenseDate || today,
        userId: user!.id,
      });
      hapticsLight();
      router.back();
    } finally {
      setSaving(false);
    }
  }, [amount, category, description, expenseDate, saving, user, router]);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader title="Add Expense" subtitle="Shop operating cost" style={styles.header} />

        <PremiumCard
          bordered
          padding="md"
          style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg }]}
        >
          {/* Category */}
          <ThemedText variant="label" color="textSecondary" style={styles.label}>
            Category
          </ThemedText>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => (
              <CategoryChip
                key={cat}
                label={CATEGORY_LABELS[cat]}
                active={category === cat}
                onPress={() => setCategory(cat)}
                style={styles.categoryChip}
              />
            ))}
          </View>

          {/* Amount */}
          <Input
            label="Amount (Rs)"
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            containerStyle={styles.inputContainer}
          />

          {/* Date */}
          <Input
            label="Date"
            value={expenseDate}
            onChangeText={setExpenseDate}
            placeholder={today}
            containerStyle={styles.inputContainer}
          />

          {/* Description */}
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Monthly shop rent"
            containerStyle={styles.inputContainer}
          />
        </PremiumCard>

        <View style={[styles.buttonRow, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}>
          <AnimatedButton
            variant="outline"
            size="lg"
            onPress={() => {
              hapticsLight();
              router.back();
            }}
            haptic={false}
            style={styles.cancelButton}
            accessibilityLabel="Cancel"
          >
            Cancel
          </AnimatedButton>
          <AnimatedButton
            variant="primary"
            size="lg"
            onPress={handleSave}
            loading={saving}
            disabled={!amount.trim()}
            haptic
            style={styles.saveButton}
            accessibilityLabel="Save expense"
          >
            Save Expense
          </AnimatedButton>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  card: {},
  label: {},
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  categoryChip: {},
  inputContainer: { marginBottom: Spacing.md },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  cancelButton: { flex: 1 },
  saveButton: { flex: 1 },
});
