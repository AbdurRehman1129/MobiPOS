/**
 * Customer form — create or edit a customer (Khata / Udhaar party).
 */

import { StyleSheet, View } from "react-native";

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
import { createCustomer, updateCustomer, getCustomerById } from "@/db";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useState } from "react";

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
      <SectionHeader
        title={customerId ? "Edit Customer" : "Add Customer"}
        subtitle="Khata / Udhaar party details"
        style={styles.header}
      />

      <PremiumCard bordered padding="md" style={styles.card}>
        <Input
          label="Customer Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Ahmed Traders"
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
          placeholder="Shop address (optional)"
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
          disabled={!name.trim()}
          haptic
          style={styles.saveButton}
        >
          {customerId ? "Update" : "Save Customer"}
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 16 },
  card: { marginHorizontal: 20, marginBottom: 16 },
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
