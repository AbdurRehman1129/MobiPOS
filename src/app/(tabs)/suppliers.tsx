import { ScrollView } from "react-native";
/**
 * Suppliers screen — parties we buy inventory from.
 * Lists all suppliers with phone and contact person. Business logic unchanged;
 * only the UI is upgraded.
 */

import { Pressable, StyleSheet, View } from "react-native";
import { useCallback, useEffect, useState } from "react";

import { AnimatedButton, EmptyState, Icon, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { SearchField } from "@/components/ui/search-field";
import { useTheme } from "@/hooks/use-theme";
import { createSupplier, listSuppliers, searchSuppliers, type Supplier } from "@/db";
import { hapticsLight } from "@/lib/haptics";
import { useRouter } from "expo-router";
import { Spacing, BorderRadius } from "@/theme/tokens";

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
    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleAddSupplier = useCallback(() => {
    hapticsLight();
    router.push("/supplier-form");
  }, [router]);

  const handleViewSupplier = useCallback((supplier: Supplier) => {
    hapticsLight();
  }, []);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
  }, []);

  return (
    <ThemedView style={styles.container} flex={1} bg="background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingVertical: Spacing.lg }}
      >
        <SectionHeader
          title="Suppliers"
          subtitle="Inventory suppliers & vendors"
          style={[styles.header, { marginBottom: Spacing.md }]}
        />

        <SearchField
          placeholder="Search suppliers by name or phone…"
          value={query}
          onChangeText={handleSearch}
          containerStyle={[
            styles.searchContainer,
            { marginHorizontal: Spacing.xl, marginBottom: Spacing.md },
          ]}
        />

        {loading || suppliers === undefined ? (
          <ThemedView style={styles.emptyContainer} bg="surface">
            <ThemedText variant="body" color="textSecondary" style={styles.emptyText}>
              Loading suppliers…
            </ThemedText>
          </ThemedView>
        ) : suppliers.length === 0 ? (
          <EmptyState
            icon="info"
            title={query ? "No suppliers found" : "No suppliers yet"}
            subtitle={
              query
                ? "Try adjusting your search"
                : "Add your first supplier to track purchases and inventory restocking."
            }
            actionLabel={query ? undefined : "Add Supplier"}
            onActionPress={handleAddSupplier}
          />
        ) : (
          <View style={styles.listContainer}>
            {suppliers.map((supplier) => (
              <Pressable
                key={supplier.id}
                onPress={() => handleViewSupplier(supplier)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Supplier ${supplier.name}`}
                style={styles.supplierRow}
              >
                <ThemedView
                  style={[styles.rowContent, { borderColor: theme.colors.surfaceHover }]}
                  bg="surface"
                >
                  <ThemedView style={styles.rowLeft}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.rowName}>
                      {supplier.name}
                    </ThemedText>
                    {supplier.phone ? (
                      <ThemedView style={styles.contactRow}>
                        <Icon name="phone" size={14} color={theme.colors.textMuted} />
                        <ThemedText variant="caption" color="textSecondary" style={styles.rowPhone}>
                          {supplier.phone}
                        </ThemedText>
                      </ThemedView>
                    ) : null}
                    {supplier.contactPerson ? (
                      <ThemedView style={styles.contactRow}>
                        <Icon name="info" size={14} color={theme.colors.textMuted} />
                        <ThemedText variant="caption" color="textMuted" style={styles.rowPhone}>
                          {supplier.contactPerson}
                        </ThemedText>
                      </ThemedView>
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
  listContainer: { paddingHorizontal: Spacing.xl },
  supplierRow: { marginBottom: Spacing.sm },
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
  rowName: {},
  contactRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  rowPhone: {},
  rowRight: { maxWidth: "48%", alignItems: "flex-end" },
  fabContainer: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxl },
});
