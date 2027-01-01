/**
 * Category add / edit form.
 */

import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";

import { useAuth } from "@/hooks/use-auth";
import { randomUUID } from "expo-crypto";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  type Category,
} from "@/db";
import { useInventoryStore } from "@/stores/inventory";

const schema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Name is too long"),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function CategoryForm() {
  const router = useRouter();
  const { user } = useAuth();
  const { loadCategories } = useInventoryStore();
  const isAdmin = user?.role === "admin";

  const params = useLocalSearchParams();
  const categoryIdFromParams = typeof params.id === "string" ? params.id : undefined;

  const [mode, setMode] = useState<"add" | "edit">(categoryIdFromParams ? "edit" : "add");
  const [categoryId, setCategoryId] = useState<string | null>(categoryIdFromParams ?? null);
  const [loading, setLoading] = useState(!!categoryIdFromParams);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", description: "" },
  });

  const loadCategory = useCallback(async (id: string) => {
    try {
      const category = await getCategoryById(id);
      if (!category) {
        setError("Category not found");
        return;
      }
      form.reset({ name: category.name, description: category.description ?? "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load category");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (categoryIdFromParams) {
      const timer = setTimeout(() => void loadCategory(categoryIdFromParams), 0);
      return () => clearTimeout(timer);
    }
  }, [categoryIdFromParams, loadCategory]);

  const onSubmit = async (values: FormValues) => {
    setError(null);
    setLoading(true);
    try {
      if (mode === "edit" && categoryId) {
        await updateCategory({ userId: user!.id, role: user!.role }, categoryId, {
          name: values.name,
          description: values.description ?? null,
        });
      } else {
        await createCategory({ userId: user!.id, role: user!.role }, {
          id: randomUUID(),
          name: values.name,
          description: values.description ?? null,
        });
      }
      await loadCategories();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!categoryId) return;
    Alert.alert(
      "Delete category",
      "Products in this category will keep their category link.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCategory({ userId: user!.id, role: user!.role }, categoryId);
              await loadCategories();
              router.back();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to delete category");
            }
          },
        },
      ]
    );
  };

  return (
    <ThemedView style={styles.container} flex={1}>
      <KeyboardAvoidingView behavior="padding" style={styles.avoider} enabled>
        <ThemedView style={styles.header} px={20} py={24}>
          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <ThemedText variant="caption">✕</ThemedText>
          </TouchableOpacity>
          <ThemedText variant="heading" weight="bold" style={styles.title}>
            {mode === "edit" ? "Edit Category" : "New Category"}
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
            {mode === "edit" ? "Update category details" : "Create a new product category"}
          </ThemedText>
        </ThemedView>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Card padding="md" style={[styles.card, { marginHorizontal: 20, marginBottom: 16 }]}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <Input
                label="Category name"
                placeholder="e.g. Mobile Phones"
                {...form.register("name")}
                error={form.formState.errors.name?.message}
              />
              <Input
                label="Description (optional)"
                placeholder="e.g. Smartphones and feature phones"
                {...form.register("description")}
                multiline
                numberOfLines={3}
              />
              {error && (
                <ThemedView style={styles.errorBanner} mb={12}>
                  <ThemedText variant="caption" color="error" style={styles.errorText}>
                    {error}
                  </ThemedText>
                </ThemedView>
              )}
              <ThemedView style={styles.actions} mt={16}>
                <Button
                  variant="outline"
                  onPress={() => router.back()}
                  disabled={loading}
                  style={[styles.button, { marginRight: 8 }]}
                >
                  Cancel
                </Button>
                <Button variant="primary" disabled={loading} style={styles.button}>
                  {mode === "edit" ? "Save Changes" : "Create Category"}
                </Button>
              </ThemedView>
              {isAdmin && mode === "edit" && categoryId ? (
                <TouchableOpacity
                  onPress={handleDelete}
                  disabled={loading}
                  style={[styles.deleteButton, loading && { opacity: 0.5 }]}
                >
                  <ThemedText variant="caption" color="error" style={styles.deleteText}>
                    Delete Category
                  </ThemedText>
                </TouchableOpacity>
              ) : null}
            </form>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  avoider: {},
  header: {},
  back: { marginBottom: 12 },
  title: { fontSize: 22, marginBottom: 4 },
  subtitle: {},
  scrollContent: { paddingHorizontal: 20, paddingBottom: 90 },
  card: { borderRadius: 14 },
  actions: { flexDirection: "row", gap: 10 },
  button: { flex: 1 },
  errorBanner: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 10,
    padding: 10,
  },
  errorText: {},
  deleteButton: { alignSelf: "center", marginTop: 10 },
  deleteText: { fontWeight: "600" },
});
