import { ScrollView } from "react-native";
/**
 * Customer form — create or edit a customer (Khata / Udhaar party).
 * All business logic is unchanged; only the UI is upgraded.
 */

import { StyleSheet } from "react-native";

import { AnimatedButton, PremiumCard, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { createCustomer, updateCustomer, getCustomerById } from "@/db";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Spacing } from "@/theme/tokens";

export default function CustomerFormScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const actor = { userId: user!.id, role: user!.role };
      if (customerId) {
        await updateCustomer(actor, customerId, {
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
        });
      } else {
        await createCustomer(actor, {
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
        });
      }
      hapticsLight();
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title={customerId ? "Edit Customer" : "Add Customer"}
          subtitle="Khata / Udhaar party details"
          style={[styles.header, { marginBottom: Spacing.lg }]}
        />

        <PremiumCard
          bordered
          padding="md"
          style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.lg }]}
        >
          <Input
            label="Customer Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Ahmed Traders"
            containerStyle={[styles.inputContainer, { marginBottom: Spacing.md }]}
          />
          <Input
            label="Phone (WhatsApp)"
            value={phone}
            onChangeText={setPhone}
            placeholder="e.g. 03001234567"
            containerStyle={[styles.inputContainer, { marginBottom: Spacing.md }]}
          />
          <Input
            label="Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Shop address (optional)"
            containerStyle={[styles.inputContainer, { marginBottom: Spacing.xs }]}
          />
        </PremiumCard>

        <ThemedView style={[styles.buttonRow, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}>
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
            disabled={!name.trim()}
            haptic
            style={styles.saveButton}
            accessibilityLabel={customerId ? "Update customer" : "Save customer"}
          >
            {customerId ? "Update" : "Save Customer"}
          </AnimatedButton>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  card: {},
  inputContainer: {},
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  cancelButton: { flex: 1 },
  saveButton: { flex: 1 },
});
