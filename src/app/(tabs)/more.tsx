/**
 * More tab — settings, security, backup, and about.
 * Premium settings hub for shop configuration and app maintenance.
 */

import { StyleSheet, View } from "react-native";
import { useCallback } from "react";

import {
  AnimatedButton,
  PremiumCard,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { hapticsLight } from "@/lib/haptics";

export default function MoreScreen() {
  const theme = useTheme();
  const { logout } = useAuth();

  const handleLogout = useCallback(() => {
    hapticsLight();
    logout();
  }, [logout]);

  const handleShopSettings = useCallback(() => {
    hapticsLight();
  }, []);

  const handleBackup = useCallback(() => {
    hapticsLight();
  }, []);

  const handleAbout = useCallback(() => {
    hapticsLight();
  }, []);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader
        title="More"
        subtitle="Shop settings, security, and support"
        style={styles.header}
      />

      {/* Shop */}
      <SectionHeader title="Shop" />
      <PremiumCard bordered padding="md" style={styles.card}>
        <ThemedView style={styles.settingRow}>
          <ThemedText variant="body" style={styles.settingIcon}>🏪</ThemedText>
          <ThemedView style={styles.settingBody} flex={1}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
              Shop settings
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
              Name, address, phone, currency, receipt footer
            </ThemedText>
          </ThemedView>
          <AnimatedButton variant="ghost" size="sm" onPress={handleShopSettings} haptic={false}>
            Open
          </AnimatedButton>
        </ThemedView>
      </PremiumCard>

      {/* Security */}
      <SectionHeader title="Security" />
      <PremiumCard bordered padding="md" style={styles.card}>
        <ThemedView style={styles.settingRow}>
          <ThemedText variant="body" style={styles.settingIcon}>🔐</ThemedText>
          <ThemedView style={styles.settingBody} flex={1}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
              PIN & lock
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
              Change PIN, auto-lock, biometric
            </ThemedText>
          </ThemedView>
          <AnimatedButton variant="ghost" size="sm" onPress={handleShopSettings} haptic={false}>
            Open
          </AnimatedButton>
        </ThemedView>
        <ThemedView style={styles.divider} />
        <ThemedView style={styles.settingRow}>
          <ThemedText variant="body" style={styles.settingIcon}>🚪</ThemedText>
          <ThemedView style={styles.settingBody} flex={1}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
              Logout
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
              Sign out and return to login screen
            </ThemedText>
          </ThemedView>
          <AnimatedButton variant="danger" size="sm" onPress={handleLogout} haptic>
            Logout
          </AnimatedButton>
        </ThemedView>
      </PremiumCard>

      {/* Data */}
      <SectionHeader title="Data" />
      <PremiumCard bordered padding="md" style={styles.card}>
        <ThemedView style={styles.settingRow}>
          <ThemedText variant="body" style={styles.settingIcon}>💾</ThemedText>
          <ThemedView style={styles.settingBody} flex={1}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
              Backup / Restore
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
              Export and import your shop database
            </ThemedText>
          </ThemedView>
          <AnimatedButton variant="ghost" size="sm" onPress={handleBackup} haptic={false}>
            Open
          </AnimatedButton>
        </ThemedView>
      </PremiumCard>

      {/* About */}
      <SectionHeader title="About" />
      <PremiumCard bordered padding="md" style={styles.card}>
        <ThemedView style={styles.settingRow}>
          <ThemedText variant="body" style={styles.settingIcon}>ℹ️</ThemedText>
          <ThemedView style={styles.settingBody} flex={1}>
            <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
              MobiPOS
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
              Manage Smart. Sell Better. v1.0.0
            </ThemedText>
          </ThemedView>
          <AnimatedButton variant="ghost" size="sm" onPress={handleAbout} haptic={false}>
            View
          </AnimatedButton>
        </ThemedView>
      </PremiumCard>

      <View style={styles.spacer} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 16 },
  card: { marginHorizontal: 20, marginBottom: 12 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingIcon: { fontSize: 24, marginRight: 12 },
  settingBody: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: "700", marginBottom: 2 },
  settingSubtitle: { fontSize: 12, color: "#64748B" },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 8 },
  spacer: { height: 20 },
});
