/**
 * Domain types for products, categories, stock movements, and serialized devices.
 * Monetary values use integer minor units (paise) to avoid floating-point errors.
 */

export type ProductCondition =
  | "new"
  | "refurbished"
  | "used"
  | "open_box"
  | "damaged";

export type StockMovementType =
  | "purchase"
  | "sale"
  | "return"
  | "damage"
  | "adjustment";

export type StockStatus = "in_stock" | "sold" | "reserved" | "damaged";

export interface Category {
  id: string;
  name: string;
  description: string | null;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  categoryId: string | null;
  name: string;
  brand: string | null;
  model: string | null;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  buyingPrice: number | null; // minor units, confidential
  sellingPrice: number; // minor units
  stockQuantity: number;
  minStockAlert: number;
  supplier: string | null;
  purchaseDate: string | null;
  warranty: string | null;
  notes: string | null;
  imageUri: string | null;
  isSerialized: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedDevice {
  id: string;
  productId: string;
  imei1: string | null;
  imei2: string | null;
  serialNumber: string | null;
  ram: string | null;
  storage: string | null;
  color: string | null;
  condition: ProductCondition | null;
  ptaApproved: boolean | null;
  stockStatus: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  serializedDeviceId: string | null;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost: number | null; // minor units, buying price at time of movement
  referenceType: string | null;
  referenceId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ProductWithCategory extends Product {
  categoryName: string | null;
  isLowStock: boolean;
  isOutOfStock: boolean;
}
