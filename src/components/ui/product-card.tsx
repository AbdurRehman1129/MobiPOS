/**
 * ProductCard — premium product card with image (expo-image), stock status
 * badge, price, and quick add-to-cart action. Used in inventory and sell grids.
 */

import { StyleSheet } from "react-native";
import { Image } from "expo-image";

import { Badge } from "@/components/ui/badge";
import { AnimatedButton } from "@/components/ui/animated-button";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Typography } from "@/theme/tokens";
import { formatMoney } from "@/types";
import { hapticsLight } from "@/lib/haptics";
import type { ProductWithCategory } from "@/db";

export interface ProductCardProps {
  product: ProductWithCategory;
  onPress?: (product: ProductWithCategory) => void;
  onAddToCart?: (product: ProductWithCategory) => void;
  showActions?: boolean;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
}

export function ProductCard({
  product,
  onPress,
  onAddToCart,
  showActions = true,
  stockStatus,
}: ProductCardProps) {
  const theme = useTheme();

  const outOfStock = product.stockQuantity <= 0;
  const lowStock = !outOfStock && product.stockQuantity <= product.minStockAlert;
  const status = stockStatus ?? (outOfStock ? "out_of_stock" : lowStock ? "low_stock" : "in_stock");

  const statusConfig: Record<string, { label: string; variant: string }> = {
    in_stock: { label: "In stock", variant: "success" },
    low_stock: { label: `Low (${product.stockQuantity})`, variant: "warning" },
    out_of_stock: { label: "Out of stock", variant: "error" },
  };
  const statusInfo = statusConfig[status];

  const imageUri = product.imageUri ? { uri: product.imageUri } : undefined;

  return (
    <ThemedView
      style={[cardStyles.container, { borderColor: theme.colors.border }]}
      bg="surface"
    >
      <ThemedView style={[cardStyles.thumbWrapper, { borderRightColor: theme.colors.borderLight }]}>
        {imageUri ? (
          <Image
            source={imageUri}
            style={cardStyles.thumbImage}
            blurRadius={4}
            contentFit="cover"
          />
        ) : (
          <ThemedView style={[cardStyles.thumbPlaceholder, { backgroundColor: theme.colors.surfaceElevated }]}>
            <ThemedText variant="body" style={cardStyles.thumbEmoji}>
              {product.categoryName?.toLowerCase().includes("mobile") ? "📱" : "📦"}
            </ThemedText>
          </ThemedView>
        )}
        <Badge variant={statusInfo.variant === "success" ? "success" : statusInfo.variant === "warning" ? "warning" : "error"} style={cardStyles.statusBadge}>
          {statusInfo.label}
        </Badge>
      </ThemedView>

      <ThemedView style={cardStyles.body}>
        <ThemedText variant="body" weight="semibold" style={cardStyles.name} numberOfLines={2}>
          {product.name}
        </ThemedText>
        {product.brand || product.model ? (
          <ThemedText variant="captionSmall" color="textSecondary" style={cardStyles.meta} numberOfLines={1}>
            {[product.brand, product.model].filter(Boolean).join("  •  ")}
          </ThemedText>
        ) : null}
        <ThemedView style={cardStyles.priceRow}>
          <ThemedText variant="body" weight="bold" style={[cardStyles.price, { color: theme.colors.brandDark }]}>
            {formatMoney(product.sellingPrice)}
          </ThemedText>
          {showActions && !outOfStock && (
            <AnimatedButton
              variant="outline"
              size="sm"
              onPress={() => {
                hapticsLight();
                onAddToCart?.(product);
              }}
              style={[
                cardStyles.addButton,
                { borderColor: theme.colors.brandDark, backgroundColor: theme.colors.brandSurface },
              ]}
              haptic={false}
            >
              +
            </AnimatedButton>
          )}
        </ThemedView>
      </ThemedView>

      {onPress && (
        <ThemedView style={cardStyles.pressHint} />
      )}
    </ThemedView>
  );
}

const cardStyles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
  },
  thumbWrapper: {
    width: 80,
    height: 80,
    borderRightWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbEmoji: { fontSize: 28 },
  statusBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
  },
  body: {
    flex: 1,
    padding: 12,
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
    lineHeight: 20,
  },
  meta: { marginBottom: 8 },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    ...Typography.moneySmall,
  },
  addButton: {
    minWidth: 32,
    minHeight: 32,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  pressHint: { width: 8 },
});
