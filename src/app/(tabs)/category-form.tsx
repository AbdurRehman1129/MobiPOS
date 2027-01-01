/**
 * Category add / edit form.
 * All business logic (Zod schema, SQLite writes, RBAC via useAuth) unchanged;
 * only the UI is upgraded to the design charter.
 */

import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { randomUUID } from "expo-crypto";

import { AnimatedButton, Card, Icon, Input, SectionHeader, ThemedText, ThemedView } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  type Category,
} from "@/db";
import { useInventoryStore } from "@/stores/inventory";
import { Spacing, BorderRadius } from "@/theme/tokens";

const schema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Name is too long"),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function CategoryForm() {
  const theme = useTheme();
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
        await createCategory(
          { userId: user!.id, role: user!.role },
          {
            id: randomUUID(),
            name: values.name,
            description: values.description ?? null,
          },
        );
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
    Alert.alert("Delete category", "Products in this category will keep their category link.", [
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
    ]);
  };

  return (
    <ThemedView style={styles.container} flex={1}>
      <KeyboardAvoidingView behavior="padding" style={styles.avoider} enabled>
        <ThemedView style={styles.header} px={Spacing.xl} py={Spacing.xl}>
          <AnimatedButton
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            haptic={false}
            accessibilityLabel="Go back"
            style={styles.back}
          >
            <Icon name="cross" size={18} color={theme.colors.textMuted} />
          </AnimatedButton>
          <ThemedText variant="heading" weight="bold" style={styles.title}>
            {mode === "edit" ? "Edit Category" : "New Category"}
          </ThemedText>
          <ThemedText variant="caption" color="textSecondary" style={styles.subtitle}>
            {mode === "edit" ? "Update category details" : "Create a new product category"}
          </ThemedText>
        </ThemedView>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Card padding="md" style={[styles.card, { marginBottom: Spacing.lg }]}>
            <ThemedView style={{ gap: Spacing.md }}>
              <Input
                label="Category name"
                placeholder="e.g. Mobile Phones"
                value={String(form.watch("name") ?? "")}
                onChangeText={(text) =>
                  form.setValue("name", text, {
                    shouldDirty: true,
                    shouldValidate: form.formState.isSubmitted,
                  })
                }
                error={form.formState.errors.name?.message}
              />
              <Input
                label="Description (optional)"
                placeholder="e.g. Smartphones and feature phones"
                value={String(form.watch("description") ?? "")}
                onChangeText={(text) =>
                  form.setValue("description", text, {
                    shouldDirty: true,
                    shouldValidate: form.formState.isSubmitted,
                  })
                }
                multiline
                numberOfLines={3}
              />
              {error && (
                <ThemedView
                  style={[
                    styles.errorBanner,
                    { backgroundColor: theme.colors.errorLight, borderColor: theme.colors.error },
                  ]}
                  mb={Spacing.md}
                >
                  <ThemedText variant="caption" color="error" style={styles.errorText}>
                    {error}
                  </ThemedText>
                </ThemedView>
              )}
              <ThemedView style={styles.actions} mt={Spacing.lg}>
                <AnimatedButton
                  variant="outline"
                  size="md"
                  onPress={() => router.back()}
                  disabled={loading}
                  haptic={false}
                  style={styles.cancelButton}
                >
                  Cancel
                </AnimatedButton>
                <AnimatedButton
                  variant="primary"
                  size="md"
                  loading={loading}
                  disabled={loading}
                  onPress={form.handleSubmit(onSubmit)}
                  haptic
                >
                  {mode === "edit" ? "Save Changes" : "Create Category"}
                </AnimatedButton>
              </ThemedView>
              {isAdmin && mode === "edit" && categoryId ? (
                <AnimatedButton
                  variant="danger"
                  size="sm"
                  onPress={handleDelete}
                  disabled={loading}
                  haptic={false}
                  accessibilityLabel="Delete category"
                >
                  Delete Category
                </AnimatedButton>
              ) : null}
            </ThemedView>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  avoider: { flex: 1 },
  header: {},
  back: { marginBottom: Spacing.sm },
  title: {},
  subtitle: { marginTop: Spacing.xs },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl },
  card: { borderRadius: BorderRadius.lg },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  cancelButton: { flexGrow: 1, flexBasis: 96 },
  errorBanner: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
  },
  errorText: {},
});
