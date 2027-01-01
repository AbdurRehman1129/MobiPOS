/**
 * Category management screen.
 * Lists categories with product counts and actions (edit / archive / delete).
 * All business logic unchanged; only the UI is upgraded to the design charter.
 */

import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useEffect, useState } from "react";

import {
  AnimatedButton,
  Badge,
  Card,
  EmptyState,
  Icon,
  Input,
  SectionHeader,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import {
  createCategory,
  setCategoryArchived,
  deleteCategory,
  countProductsInCategory,
  listCategories,
  type Category,
} from "@/db";
import { useInventoryStore } from "@/stores/inventory";
import { Spacing, BorderRadius } from "@/theme/tokens";

export default function CategoryList() {
  const theme = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { categories, loadCategories, setSelectedCategory, selectedCategory } = useInventoryStore();

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const loadCounts = async () => {
      const next: Record<string, number> = {};
      for (const category of categories) {
        try {
          next[category.id] = await countProductsInCategory(category.id);
        } catch {
          next[category.id] = 0;
        }
      }
      setCounts(next);
    };
    loadCounts();
  }, [categories]);

  const handleCreate = async () => {
    if (!name.trim()) {
      setError("Category name is required");
      return;
    }
    setError(null);
    try {
      await createCategory(
        { userId: user!.id, role: user!.role },
        { id: randomUUID(), name: name.trim(), description: null }
      );
      setName("");
      setAdding(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await setCategoryArchived({ userId: user!.id, role: user!.role }, id, true);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive category");
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      "Delete category",
      "Products in this category will keep their category link.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: async () => {
          try {
            await deleteCategory({ userId: user!.id, role: user!.role }, id);
            await loadCategories();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete category");
          }
        } },
      ]
    );
  };

  const handleEditPress = (id: string) => {
    router.push(`/(tabs)/category-form?id=${id}`);
  };

  return (
    <ThemedView style={styles.container} flex={1}>
      <ThemedView style={styles.header} py={Spacing.xl} px={Spacing.xl}>
        <SectionHeader title="Categories" subtitle="Organize products into categories" />
      </ThemedView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick add bar */}
        <ThemedView style={styles.card} px={Spacing.xl} py={Spacing.md} mb={Spacing.md}>
          <ThemedView style={styles.addRow}>
            <Input
              placeholder="New category name"
              value={name}
              onChangeText={setName}
              error={error ?? undefined}
              style={styles.input}
            />
            <AnimatedButton
              variant="primary"
              size="sm"
              disabled={!name.trim() || adding}
              loading={adding}
              onPress={handleCreate}
              haptic={false}
              accessibilityLabel="Add category"
            >
              Add
            </AnimatedButton>
          </ThemedView>
          {error && (
            <ThemedText variant="caption" color="error" style={[styles.errorText, { marginTop: Spacing.xs }]}>
              {error}
            </ThemedText>
          )}
        </ThemedView>

        {/* Category list */}
        {categories.length === 0 ? (
          <EmptyState
            icon="separator"
            title="No categories yet"
            subtitle="Add your first category to start organizing products"
          />
        ) : (
          categories.map((category) => {
            const archived = category.isArchived === true;
            const productCount = counts[category.id] ?? 0;
            return (
              <Card
                key={category.id}
                elevated
                padding="md"
                style={[styles.categoryCard, { borderColor: theme.colors.surfaceHover }]}
              >
                <ThemedView style={styles.categoryRow}>
                  <ThemedView style={styles.categoryInfo}>
                    <ThemedText variant="body" weight="semibold" color="text" style={styles.categoryName}>
                      {category.name}
                    </ThemedText>
                    <ThemedView style={styles.categoryMetaRow}>
                      <ThemedText variant="caption" color="textSecondary" style={styles.categoryMeta}>
                        {productCount} product{productCount !== 1 ? "s" : ""}
                      </ThemedText>
                      <Badge
                        variant={archived ? "error" : "success"}
                        style={styles.statusBadge}
                      >
                        {archived ? "Archived" : "Active"}
                      </Badge>
                    </ThemedView>
                  </ThemedView>
                  <ThemedView style={styles.categoryActions}>
                    <AnimatedButton
                      variant="ghost"
                      size="sm"
                      onPress={() => handleEditPress(category.id)}
                      haptic={false}
                      accessibilityLabel={`Edit ${category.name}`}
                    >
                      Edit
                    </AnimatedButton>
                    {isAdmin && !archived ? (
                      <AnimatedButton
                        variant="danger"
                        size="sm"
                        onPress={() => handleArchive(category.id)}
                        haptic={false}
                        accessibilityLabel={`Archive ${category.name}`}
                      >
                        Archive
                      </AnimatedButton>
                    ) : null}
                    {isAdmin && archived ? (
                      <AnimatedButton
                        variant="danger"
                        size="sm"
                        onPress={() => handleDelete(category.id)}
                        haptic={false}
                        accessibilityLabel={`Delete ${category.name}`}
                      >
                        Delete
                      </AnimatedButton>
                    ) : null}
                  </ThemedView>
                </ThemedView>
              </Card>
            );
          })
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {},
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl },
  card: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  addRow: { flexDirection: "row", gap: Spacing.sm, alignItems: "center" },
  input: { flex: 1 },
  errorText: {},
  categoryCard: { marginBottom: Spacing.sm },
  categoryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  categoryInfo: { flex: 1 },
  categoryMetaRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  categoryName: {},
  categoryMeta: {},
  statusBadge: {},
  categoryActions: { gap: Spacing.sm },
});
