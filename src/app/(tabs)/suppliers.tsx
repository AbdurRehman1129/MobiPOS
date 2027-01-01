/**
 * Suppliers screen — parties we buy inventory from.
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
import {
  createSupplier,
  listSuppliers,
  searchSuppliers,
  type Supplier,
} from "@/db";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

export default function SuppliersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [suppliers, setSuppliers] = useState<Supplier[] | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = query ? await searchSuppliers(query) : await listSuppliers();
        if (!cancelled) setSuppliers(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [query]);

  async function handleAddSupplier() {
    hapticsLight();
    router.push("/supplier-form");
  }

  async function handleViewSupplier(supplier: Supplier) {
    hapticsLight();
  }

  async function handleSearch(value: string) {
    setQuery(value);
  }

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <SectionHeader title="Suppliers" subtitle="Inventory suppliers & vendors" style={styles.header} />

      <SearchField
        placeholder="Search suppliers by name or phone…"
        value={query}
        onChangeText={handleSearch}
        containerStyle={styles.searchContainer}
      />

      {loading || suppliers === undefined ? (
        <ThemedView style={styles.emptyContainer} bg="surface">
          <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
            Loading suppliers…
          </ThemedText>
        </ThemedView>
      ) : suppliers.length === 0 ? (
        <EmptyState
          title={query ? "No suppliers found" : "No suppliers yet"}
          subtitle={query
            ? "Try adjusting your search"
            : "Add your first supplier to track purchases and inventory restocking."}
          actionLabel={query ? undefined : "Add Supplier"}
          onActionPress={handleAddSupplier}
        />
      ) : (
        <View style={styles.listContainer}>
          {suppliers.map((supplier) => (
            <Pressable
              key={supplier.id}
              onPress={() => handleViewSupplier(supplier)}
              style={styles.supplierRow}
            >
              <ThemedView style={styles.rowContent} bg="surface">
                <ThemedView style={styles.rowLeft}>
                  <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                    {supplier.name}
                  </ThemedText>
                  {supplier.phone ? (
                    <ThemedText variant="caption" color="textSecondary" style={styles.rowPhone}>
                      {supplier.phone}
                    </ThemedText>
                  ) : null}
                  {supplier.contactPerson ? (
                    <ThemedText variant="caption" color="textMuted" style={styles.rowPhone}>
                      👤 {supplier.contactPerson}
                    </ThemedText>
                  ) : null}
                </ThemedView>
                <ThemedView style={styles.rowRight}>
                  <ThemedText variant="captionSmall" color="textSecondary">
                    Supplier
                  </ThemedText>
                </ThemedView>
              </ThemedView>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.fabContainer}>
        <AnimatedButton variant="primary" size="lg" onPress={handleAddSupplier} haptic>
          + Add Supplier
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
  supplierRow: { marginBottom: 8 },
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
  rowName: { fontSize: 15, marginBottom: 2 },
  rowPhone: { fontSize: 13 },
  rowRight: { alignItems: "flex-end" },
  fabContainer: { marginHorizontal: 20, marginBottom: 30 },
});
