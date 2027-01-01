/**
 * Inventory state (Zustand).
 * Holds products, categories, and UI filters for the inventory module.
 */

import { create } from "zustand";

import {
  listCategories,
  listProducts,
  searchProducts,
  listLowStockProducts,
  listOutOfStockProducts,
  type ProductWithCategory,
} from "@/db";

export interface InventoryState {
  products: ProductWithCategory[];
  categories: Awaited<ReturnType<typeof listCategories>>;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  showLowStockOnly: boolean;
  showOutOfStockOnly: boolean;
  selectedCategory: string | null;

  loadCategories: () => Promise<void>;
  loadProducts: () => Promise<void>;
  refresh: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  setShowLowStockOnly: (v: boolean) => void;
  setShowOutOfStockOnly: (v: boolean) => void;
  setSelectedCategory: (categoryId: string | null) => void;
  filteredProducts: () => ProductWithCategory[];
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  categories: [],
  isLoading: false,
  error: null,
  searchQuery: "",
  showLowStockOnly: false,
  showOutOfStockOnly: false,
  selectedCategory: null,

  loadCategories: async () => {
    try {
      const categories = await listCategories();
      set({ categories });
    } catch (error) {
      set({ error: "Failed to load categories" });
      console.error(error);
    }
  },

  loadProducts: async () => {
    set({ isLoading: true, error: null });
    try {
      const { searchQuery, showLowStockOnly, showOutOfStockOnly, selectedCategory } = get();
      let products: ProductWithCategory[];

      if (searchQuery.trim()) {
        products = await searchProducts(searchQuery);
      } else if (showLowStockOnly) {
        products = await listLowStockProducts();
      } else if (showOutOfStockOnly) {
        products = await listOutOfStockProducts();
      } else {
        products = await listProducts();
      }

      if (selectedCategory) {
        products = products.filter((p) => p.categoryId === selectedCategory);
      }

      set({ products, isLoading: false });
    } catch (error) {
      set({ error: "Failed to load products", isLoading: false });
      console.error(error);
    }
  },

  refresh: async () => {
    await get().loadCategories();
    await get().loadProducts();
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
    get().loadProducts();
  },

  setShowLowStockOnly: (v) => {
    set({ showLowStockOnly: v, showOutOfStockOnly: false });
    get().loadProducts();
  },

  setShowOutOfStockOnly: (v) => {
    set({ showOutOfStockOnly: v, showLowStockOnly: false });
    get().loadProducts();
  },

  setSelectedCategory: (categoryId) => {
    set({ selectedCategory: categoryId });
    get().loadProducts();
  },

  filteredProducts: () => {
    const { products, searchQuery, showLowStockOnly, showOutOfStockOnly, selectedCategory } = get();
    return products.filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!p.name.toLowerCase().includes(q) &&
            !p.model?.toLowerCase().includes(q) &&
            !p.brand?.toLowerCase().includes(q) &&
            !p.sku?.toLowerCase().includes(q) &&
            !p.barcode?.toLowerCase().includes(q)) return false;
      }
      if (showLowStockOnly && !p.isLowStock) return false;
      if (showOutOfStockOnly && !p.isOutOfStock) return false;
      if (selectedCategory && p.categoryId !== selectedCategory) return false;
      return true;
    });
  },
}));
