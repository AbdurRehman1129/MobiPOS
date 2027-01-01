import { ScrollView } from "react-native";
/**
 * Purchases screen — stock in from suppliers.
 * All business logic is unchanged; only the UI is upgraded.
 */

import { Pressable, StyleSheet } from "react-native";

import { AnimatedButton, EmptyState, Icon, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { listPurchases, type Purchase } from "@/db";
import { Spacing, BorderRadius, Typography } from "@/theme/tokens";

export default function PurchasesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [purchases, setPurchases] = useState<Purchase[] | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await listPurchases();
        if (!cancelled) setPurchases(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddPurchase() {
    hapticsLight();
    router.push("/purchase-form");
  }

  async function handleSearch(value: string) {
    setQuery(value);
  }

  const filtered = (purchases ?? []).filter((p) =>
    p.referenceNumber.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title="Purchases"
          subtitle="Stock in from suppliers"
          style={[styles.header, { marginBottom: Spacing.md }]}
        />

        <SearchField
          placeholder="Search purchases by reference number…"
          value={query}
          onChangeText={handleSearch}
          containerStyle={[
            styles.searchContainer,
            { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
          ]}
        />

        {loading || purchases === undefined ? (
          <ThemedView style={styles.emptyContainer} bg="surface">
            <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
              Loading purchases…
            </ThemedText>
          </ThemedView>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="cash"
            title={query ? "No purchases found" : "No purchases yet"}
            subtitle={
              query
                ? "Try adjusting your search"
                : "Record your first purchase to track inventory restocking and supplier payments."
            }
            actionLabel={query ? undefined : "Record Purchase"}
            onActionPress={handleAddPurchase}
          />
        ) : (
          <ThemedView style={[styles.listContainer, { paddingHorizontal: Spacing.xl }]}>
            {filtered.map((purchase) => (
              <Pressable
                key={purchase.id}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Purchase ${purchase.referenceNumber}, total ${formatMoney(purchase.total)}`}
                style={styles.purchaseRow}
              >
                <ThemedView
                  style={[styles.rowContent, { borderColor: theme.colors.surfaceHover }]}
                  bg="surface"
                >
                  <ThemedView style={styles.rowLeft}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.rowRef}>
                      #{purchase.referenceNumber}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.rowDate}>
                      {new Date(purchase.createdAt).toLocaleDateString()}
                    </ThemedText>
                  </ThemedView>
                  <ThemedView style={styles.rowRight}>
                    <ThemedText
                      variant="bodySmall"
                      weight="bold"
                      color="text"
                      style={[styles.rowTotal, Typography.moneySmall]}
                    >
                      {formatMoney(purchase.total)}
                    </ThemedText>
                    <ThemedText variant="captionSmall" color="textMuted" style={styles.rowStatusLabel}>
                      {purchase.paymentStatus}
                    </ThemedText>
                  </ThemedView>
                  <Icon
                    name="chevronRight"
                    size={16}
                    color={theme.colors.textMuted}
                    style={styles.rowChevron}
                  />
                </ThemedView>
              </Pressable>
            ))}
          </ThemedView>
        )}

        <ThemedView
          style={[styles.fabContainer, { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl }]}
        >
          <AnimatedButton variant="primary" size="lg" onPress={handleAddPurchase} haptic>
            + Record Purchase
          </AnimatedButton>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
  searchContainer: {},
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xxl },
  emptyText: { textAlign: "center" },
  listContainer: {},
  purchaseRow: { marginBottom: Spacing.sm },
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
  rowRef: {},
  rowDate: {},
  rowRight: { maxWidth: "48%", alignItems: "flex-end" },
  rowTotal: {},
  rowStatusLabel: {},
  rowChevron: {},
  fabContainer: {},
});
