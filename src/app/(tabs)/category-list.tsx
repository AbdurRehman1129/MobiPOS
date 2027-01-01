/**
 * Category management screen.
 * Lists categories with product counts and actions (edit / archive / delete).
 */

import { Alert, Pressable, ScrollView, StyleSheet, View, type ViewProps } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";

import { useAuth } from "@/hooks/use-auth";
import { randomUUID } from "expo-crypto";

import {
  createCategory,
  setCategoryArchived,
  deleteCategory,
  countProductsInCategory,
  listCategories,
  type Category,
} from "@/db";
import { useInventoryStore } from "@/stores/inventory";

export default function CategoryList() {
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
      <ThemedView style={styles.header} py={24} px={20}>
        <ThemedText variant="heading" weight="bold" style={styles.title}>
          Categories
        </ThemedText>
        <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
          Organize products into categories
        </ThemedText>
      </ThemedView>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick add bar */}
        <ThemedView style={styles.card} px={20} py={16} mb={12}>
          <ThemedView style={styles.addRow}>
            <Input
              placeholder="New category name"
              value={name}
              onChangeText={setName}
              error={error ?? undefined}
              style={styles.input}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={!name.trim() || adding}
              loading={adding}
              onPress={handleCreate}
              style={styles.addButton}
            >
              Add
            </Button>
          </ThemedView>
        </ThemedView>

        {/* Category list */}
        {categories.length === 0 ? (
          <ThemedView style={styles.empty} px={20}>
            <ThemedView style={styles.emptyIcon}>📂</ThemedView>
            <ThemedText variant="body" weight="semibold" style={styles.emptyTitle}>
              No categories yet
            </ThemedText>
            <ThemedText variant="caption" color="textSecondary" style={styles.emptySubtitle}>
              Add your first category to start organizing products
            </ThemedText>
          </ThemedView>
        ) : (
          categories.map((category) => {
            const archived = category.isArchived === true;
            const productCount = counts[category.id] ?? 0;
            return (
              <Card key={category.id} elevated padding="md" style={styles.categoryCard}>
                <ThemedView style={styles.categoryRow}>
                  <ThemedView style={styles.categoryInfo}>
                    <ThemedText variant="body" weight="semibold" style={styles.categoryName}>
                      {category.name}
                    </ThemedText>
                    <ThemedText variant="caption" color="textSecondary" style={styles.categoryMeta}>
                      {productCount} product{productCount !== 1 ? "s" : ""} •
                      {archived ? "Archived" : "Active"}
                    </ThemedText>
                  </ThemedView>
                  <ThemedView style={styles.categoryActions}>
                    <Button variant="ghost" size="sm" onPress={() => handleEditPress(category.id)}>
                      Edit
                    </Button>
                    {isAdmin && !archived ? (
                      <Button variant="danger" size="sm" onPress={() => handleArchive(category.id)}>
                        Archive
                      </Button>
                    ) : null}
                    {isAdmin && archived ? (
                      <Button variant="danger" size="sm" onPress={() => handleDelete(category.id)}>
                        Delete
                      </Button>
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
  title: { fontSize: 24 },
  subtitle: { marginTop: 4 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 90 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  addRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  input: { flex: 1 },
  addButton: { minWidth: 70 },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "600", marginBottom: 6 },
  emptySubtitle: { textAlign: "center" },
  categoryCard: { marginBottom: 12 },
  categoryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  categoryInfo: { flex: 1 },
  categoryName: { fontSize: 16 },
  categoryMeta: { marginTop: 2 },
  categoryActions: { gap: 8 },
});
