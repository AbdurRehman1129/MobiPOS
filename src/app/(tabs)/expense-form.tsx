/**
 * Expense form — record a shop operating expense.
 */

import { Pressable, StyleSheet, View } from "react-native";

import {
  AnimatedButton,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import { createExpense, type ExpenseCategory } from "@/db";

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
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const [category, setCategory] = useState<ExpenseCategory>("misc");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  async function handleSave() {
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
  }

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Add Expense" subtitle="Shop operating cost" style={styles.header} />

      <PremiumCard bordered padding="md" style={styles.card}>
        {/* Category */}
        <ThemedText variant="label" color="textSecondary" style={styles.label}>
          Category
        </ThemedText>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[
                styles.categoryChip,
                category === cat && {
                  borderColor: theme.colors.brand,
                  backgroundColor: theme.colors.brandSurface,
                },
              ]}
            >
              <ThemedText variant="captionSmall" weight="medium" color={category === cat ? theme.colors.brandDark : theme.colors.textSecondary} style={styles.categoryChipText}>
                {CATEGORY_LABELS[cat]}
              </ThemedText>
            </Pressable>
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

      <View style={styles.buttonRow}>
        <AnimatedButton
          variant="outline"
          size="lg"
          onPress={() => {
            hapticsLight();
            router.back();
          }}
          haptic={false}
          style={styles.cancelButton}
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
        >
          Save Expense
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 16 },
  card: { marginHorizontal: 20, marginBottom: 16 },
  label: { fontSize: 12, textTransform: "uppercase", marginBottom: 8 },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  categoryChipText: { fontSize: 12 },
  inputContainer: { marginBottom: 14 },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 30,
  },
  cancelButton: { flex: 1 },
  saveButton: { flex: 1 },
});
