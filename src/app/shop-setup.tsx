/**
 * Shop setup / onboarding screen.
 * Captures shop name, owner, address, phone, WhatsApp, PIN, currency,
 * warranty policy, receipt footer, and optional logo.
 * Shown only on first launch (or when shop settings are missing).
 */

import { useState, useEffect } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";

import { AnimatedButton, Input, PremiumCard, ThemedText, Spinner } from "@/components/ui";
import { getShopSettings, upsertShopSettings, writeAuditLog } from "@/db";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { Spacing, BorderRadius } from "@/theme/tokens";

export default function ShopSetupScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const [settings, setSettings] = useState<{
    shopName: string;
    ownerName: string;
    address: string;
    phone: string;
    whatsappNumber: string;
    currency: string;
    warrantyPolicy: string;
    receiptFooter: string;
    logoUri: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getShopSettings();
      setLoading(true);
      if (s) {
        setSettings({
          shopName: s.shopName,
          ownerName: s.ownerName,
          address: s.address,
          phone: s.phone,
          whatsappNumber: s.whatsappNumber,
          currency: s.currency,
          warrantyPolicy: s.warrantyPolicy,
          receiptFooter: s.receiptFooter,
          logoUri: s.logoUri,
        });
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner size="lg" />;

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.granted !== true) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      setSettings((prev) => (prev ? { ...prev, logoUri: result.assets[0].uri } : null));
    }
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await upsertShopSettings({
        shopName: settings.shopName,
        ownerName: settings.ownerName,
        address: settings.address,
        phone: settings.phone,
        whatsappNumber: settings.whatsappNumber,
        currency: settings.currency as any,
        warrantyPolicy: settings.warrantyPolicy,
        receiptFooter: settings.receiptFooter,
        logoUri: settings.logoUri,
      });
      await writeAuditLog({
        userId: user?.id ?? null,
        action: "shop_setup",
        entityType: "shop_settings",
        entityId: "single",
        metadata: { shopName: settings.shopName },
      });
    } catch {
      // Error handled by UI in a later phase
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.xxl }]}
      >
        <PremiumCard bordered padding="md" style={styles.card}>
          <ThemedText variant="heading" color="text" style={[styles.title, { textAlign: "center" }]}>
            Shop Setup
          </ThemedText>
          <ThemedText
            variant="bodySmall"
            color="textSecondary"
            style={[styles.subtitle, { textAlign: "center", marginBottom: Spacing.lg }]}
          >
            Configure your shop details. These appear on receipts and throughout the app.
          </ThemedText>

          <View style={[styles.logoRow, { marginBottom: Spacing.lg }]}>
            <View
              style={[
                styles.logoPreview,
                { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceElevated },
              ]}
            >
              {settings?.logoUri ? (
                <ImagePreview uri={settings.logoUri} />
              ) : (
                <View style={[styles.emptyLogo, { backgroundColor: theme.colors.surfaceHover }]} />
              )}
            </View>
            <AnimatedButton
              variant="outline"
              size="sm"
              onPress={handlePickImage}
              haptic={false}
              style={styles.pickImageBtn}
              accessibilityLabel="Choose shop logo"
            >
              Choose Logo
            </AnimatedButton>
          </View>

          <Input
            label="Shop Name"
            value={settings?.shopName ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, shopName: v } : null))}
          />
          <Input
            label="Owner Name"
            value={settings?.ownerName ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, ownerName: v } : null))}
          />
          <Input
            label="Address"
            value={settings?.address ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, address: v } : null))}
          />
          <Input
            label="Phone"
            value={settings?.phone ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, phone: v } : null))}
            keyboardType="phone-pad"
          />
          <Input
            label="WhatsApp Number"
            value={settings?.whatsappNumber ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, whatsappNumber: v } : null))}
            keyboardType="phone-pad"
          />
          <Input
            label="Currency"
            value={settings?.currency ?? "PKR"}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, currency: v } : null))}
          />
          <Input
            label="Warranty Policy"
            value={settings?.warrantyPolicy ?? ""}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, warrantyPolicy: v } : null))}
          />
          <Input
            label="Receipt Footer (thank-you message)"
            value={settings?.receiptFooter ?? "Thank you for shopping with us!"}
            onChangeText={(v: string) => setSettings((s) => (s ? { ...s, receiptFooter: v } : null))}
          />

          <AnimatedButton
            variant="primary"
            size="lg"
            disabled={saving || !settings?.shopName}
            onPress={handleSave}
            loading={saving}
            haptic
            style={styles.saveButton}
            accessibilityLabel="Save shop settings"
          >
            Save & Continue
          </AnimatedButton>
        </PremiumCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ImagePreview({ uri }: { uri: string }) {
  return <Image style={styles.previewImage} source={{ uri }} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.lg },
  card: { width: "100%", maxWidth: 460, alignSelf: "center" },
  title: { marginBottom: Spacing.xs },
  subtitle: {},
  logoRow: {
    flexWrap: "wrap",
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    justifyContent: "center",
  },
  logoPreview: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  emptyLogo: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
  },
  previewImage: {
    width: 80,
    height: 80,
  },
  pickImageBtn: { alignSelf: "center" },
  saveButton: { marginTop: Spacing.lg },
});
