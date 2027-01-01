import { ScrollView } from "react-native";
/**
 * Supplier form — create or edit a supplier.
 */

import { StyleSheet, View } from "react-native";

import { AnimatedButton, PremiumCard, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { createSupplier } from "@/db";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Spacing } from "@/theme/tokens";

export default function SupplierFormScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const actor = { userId: user!.id, role: user!.role };
      await createSupplier(actor, {
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        contactPerson: contactPerson.trim() || null,
      });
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
          title="Add Supplier"
          subtitle="Inventory supplier details"
          style={[styles.header, { marginBottom: Spacing.md }]}
        />

        <PremiumCard
          bordered
          padding="md"
          style={[styles.card, { marginHorizontal: Spacing.xl, marginBottom: Spacing.md }]}
        >
          <Input
            label="Supplier Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mobile Distributors Co."
            containerStyle={styles.inputContainer}
          />
          <Input
            label="Phone (WhatsApp)"
            value={phone}
            onChangeText={setPhone}
            placeholder="e.g. 03001234567"
            containerStyle={styles.inputContainer}
          />
          <Input
            label="Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Supplier address (optional)"
            containerStyle={styles.inputContainer}
          />
          <Input
            label="Contact Person"
            value={contactPerson}
            onChangeText={setContactPerson}
            placeholder="Contact name (optional)"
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
          >
            Save Supplier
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
  inputContainer: { marginBottom: Spacing.md },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  cancelButton: { flex: 1 },
  saveButton: { flex: 1 },
});
