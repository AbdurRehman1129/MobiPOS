import { ScrollView } from "react-native";
/**
 * Backup / Restore screen.
 * Encrypted database exports (the live DB is SQLCipher-encrypted at rest)
 * and validated restores with automatic rollback via a safety backup.
 * Admin only.
 */

import { Alert, StyleSheet, View } from "react-native";
import { useCallback, useState } from "react";

import { AnimatedButton, PremiumCard, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { hapticsLight } from "@/lib/haptics";
import { createBackup, getLastBackupAt, restoreBackup } from "@/lib/backup";
import { useRouter } from "expo-router";
import { Spacing } from "@/theme/tokens";

export default function BackupScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const loadLastBackup = useCallback(async () => {
    const at = await getLastBackupAt();
    setLastBackup(at);
  }, []);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return iso;
    }
  };

  const handleCreateBackup = useCallback(async () => {
    hapticsLight();
    if (!isAdmin) return;
    setStatus(null);
    const result = await createBackup();
    setStatus({ kind: result.ok ? "success" : "error", message: result.message });
    if (result.ok) {
      await loadLastBackup();
    }
  }, [isAdmin, loadLastBackup]);

  const handleRestoreBackup = useCallback(async () => {
    hapticsLight();
    if (!isAdmin) return;
    Alert.alert(
      "Restore from backup?",
      "This will replace all current data (sales, products, customers, settings) with the backup file's data. A safety backup of the current database is created automatically.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Restore",
          style: "destructive",
          onPress: async () => {
            setStatus(null);
            const result = await restoreBackup();
            setStatus({ kind: result.ok ? "success" : "error", message: result.message });
            if (result.ok) {
              await loadLastBackup();
            }
          },
        },
      ],
    );
  }, [isAdmin, loadLastBackup]);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title="Backup / Restore"
          subtitle="Encrypted database exports and imports"
          style={styles.header}
        />

        {status && (
          <PremiumCard
            bordered
            padding="md"
            style={[
              styles.card,
              {
                marginHorizontal: Spacing.xl,
                marginBottom: Spacing.md,
                borderColor: status.kind === "success" ? theme.colors.success : theme.colors.error,
              },
            ]}
          >
            <ThemedText
              variant="caption"
              color={status.kind === "success" ? "brand" : "error"}
              style={styles.statusText}
            >
              {status.message}
            </ThemedText>
          </PremiumCard>
        )}

        <SectionHeader title="Database" />
        <PremiumCard bordered padding="md" style={styles.card}>
          <ThemedView style={styles.settingRow}>
            <ThemedView style={styles.settingBody} flex={1}>
              <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
                Last backup
              </ThemedText>
              <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
                {lastBackup ? formatDate(lastBackup) : "Never"}
              </ThemedText>
            </ThemedView>
            <AnimatedButton
              variant="ghost"
              size="sm"
              onPress={handleCreateBackup}
              disabled={!isAdmin}
              haptic={false}
            >
              {isAdmin ? "Back up now" : "Admin only"}
            </AnimatedButton>
          </ThemedView>
        </PremiumCard>

        {isAdmin && (
          <PremiumCard bordered padding="md" style={styles.card}>
            <ThemedView style={styles.settingRow}>
              <ThemedView style={styles.settingBody} flex={1}>
                <ThemedText variant="body" weight="semibold" color="text" style={styles.settingTitle}>
                  Restore from backup
                </ThemedText>
                <ThemedText variant="caption" color="textSecondary" style={styles.settingSubtitle}>
                  Pick a .mbak backup file. Replaces all current data.
                </ThemedText>
              </ThemedView>
              <AnimatedButton variant="primary" size="sm" onPress={handleRestoreBackup} haptic>
                Choose file
              </AnimatedButton>
            </ThemedView>
          </PremiumCard>
        )}

        {!isAdmin && (
          <PremiumCard bordered padding="md" style={styles.card}>
            <ThemedText variant="caption" color="textSecondary" style={styles.hint}>
              Backup and restore are admin-only operations.
            </ThemedText>
          </PremiumCard>
        )}

        <View style={styles.spacer} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  card: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  settingRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingBody: { flex: 1 },
  settingTitle: {},
  settingSubtitle: {},
  statusText: { textAlign: "center" },
  hint: { textAlign: "center" },
  spacer: { height: Spacing.md },
});
