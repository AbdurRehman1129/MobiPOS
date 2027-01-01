/**
 * Purchases screen — stock in from suppliers.
 */

import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AnimatedButton,
  EmptyState,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { listPurchases, type Purchase } from "@/db";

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
    return () => { cancelled = true; };
  }, []);

  async function handleAddPurchase() {
    hapticsLight();
    router.push("/purchase-form");
  }

  async function handleSearch(value: string) {
    setQuery(value);
  }

  const filtered = (purchases ?? []).filter((p) =>
    p.referenceNumber.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Purchases" subtitle="Stock in from suppliers" style={styles.header} />

      <SearchField
        placeholder="Search purchases by reference number…"
        value={query}
        onChangeText={handleSearch}
        containerStyle={styles.searchContainer}
      />

      {loading || purchases === undefined ? (
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading purchases…
          </ThemedText>
        </ThemedView>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? "No purchases found" : "No purchases yet"}
          subtitle={query
            ? "Try adjusting your search"
            : "Record your first purchase to track inventory restocking and supplier payments."}
          actionLabel={query ? undefined : "Record Purchase"}
          onActionPress={handleAddPurchase}
        />
      ) : (
        <View style={styles.listContainer}>
          {filtered.map((purchase) => (
            <Pressable key={purchase.id} style={styles.purchaseRow}>
              <ThemedView style={styles.rowContent} bg="surface">
                <ThemedView style={styles.rowLeft}>
                  <ThemedText variant="body" weight="semibold" color="text" style={styles.rowRef}>
                    #{purchase.referenceNumber}
                  </ThemedText>
                  <ThemedText variant="caption" color="textSecondary" style={styles.rowDate}>
                    {new Date(purchase.createdAt).toLocaleDateString()}
                  </ThemedText>
                </ThemedView>
                <ThemedView style={styles.rowRight}>
                  <ThemedText variant="body" weight="bold" color={theme.colors.text} style={styles.rowTotal}>
                    {formatMoney(purchase.total)}
                  </ThemedText>
                  <ThemedText variant="captionSmall" color="textMuted" style={styles.rowStatusLabel}>
                    {purchase.paymentStatus}
                  </ThemedText>
                </ThemedView>
              </ThemedView>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.fabContainer}>
        <AnimatedButton variant="primary" size="lg" onPress={handleAddPurchase} haptic>
          + Record Purchase
        </AnimatedButton>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 12 },
  searchContainer: { marginHorizontal: 20, marginBottom: 12 },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { textAlign: "center" },
  listContainer: { paddingHorizontal: 20 },
  purchaseRow: { marginBottom: 8 },
  rowContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rowLeft: { flex: 1 },
  rowRef: { fontSize: 15, marginBottom: 2 },
  rowDate: { fontSize: 13 },
  rowRight: { alignItems: "flex-end" },
  rowTotal: { fontSize: 16 },
  rowStatusLabel: { fontSize: 10, marginTop: 2 },
  fabContainer: { marginHorizontal: 20, marginBottom: 30 },
});
