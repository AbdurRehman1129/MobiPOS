/**
 * Database barrel export.
 */

export { getDatabase, closeDatabase, DATABASE_NAME } from "@/db/connection";
export { migrate, seedDefaultData, SCHEMA_VERSION } from "@/db/migrations";
export {
  getShopSettings,
  upsertShopSettings,
  updateLogoUri,
  updateAdminPinHash,
  mapShopSettingsRow,
} from "@/db/repositories/shop-settings";
export {
  getUserById,
  getUserByUsername,
  createUser,
  updateUserPin,
  setUserActive,
  listUsers,
  mapUserRow,
} from "@/db/repositories/users";
export {
  writeAuditLog,
  listAuditLogs,
  type AuditLogEntry,
  mapAuditLogRow,
} from "@/db/repositories/audit-log";
export {
  listCategories,
  listAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  setCategoryArchived,
  deleteCategory,
  countProductsInCategory,
  mapCategoryRow,
} from "@/db/repositories/categories";
export {
  createCustomer,
  getCustomerById,
  listCustomers,
  searchCustomers,
  updateCustomer,
  type Customer,
} from "@/db/repositories/customers";
export {
  createSupplier,
  getSupplierById,
  listSuppliers,
  searchSuppliers,
  updateSupplier,
  setSupplierArchived,
  type Supplier,
} from "@/db/repositories/suppliers";
export {
  createPurchase,
  getPurchase,
  listPurchases,
  updatePurchasePayment,
  type Purchase,
  type PurchaseWithItems,
  type PurchaseItemInput,
} from "@/db/repositories/purchases";
export {
  createExpense,
  getExpenseById,
  listExpenses,
  totalExpenses,
  updateExpense,
  deleteExpense,
  type Expense,
  type ExpenseCategory,
} from "@/db/repositories/expenses";
export {
  listProducts,
  getProductById,
  searchProducts,
  listLowStockProducts,
  listOutOfStockProducts,
  createProduct,
  updateProduct,
  setProductArchived,
  deleteProduct,
  setStockQuantity,
  weightedAverageCost,
  mapProductRow,
  mapProductWithCategoryRow,
} from "@/db/repositories/products";
export {
  createStockMovement,
  listStockMovementsForProduct,
  listRecentStockMovements,
  mapStockMovementRow,
} from "@/db/repositories/stock-movements";
export type { StockMovementWithProduct } from "@/db/repositories/stock-movements";
export {
  createSale,
  getSale,
  listSales,
  type Sale,
  type SaleWithItems,
} from "@/db/repositories/sales";
export {
  createSerializedDevice,
  getSerializedDeviceById,
  listSerializedDevicesForProduct,
  findSerializedDeviceByImei,
  updateSerializedDevice,
  deleteSerializedDevice,
  mapSerializedDeviceRow,
} from "@/db/repositories/serialized-devices";

// Domain types
export type {
  ShopSettings,
  User,
  Role,
  Currency,
  MinorUnits,
} from "@/types";
export type {
  Category,
  Product,
  ProductWithCategory,
  SerializedDevice,
  StockMovement,
  StockMovementType,
  StockStatus,
  ProductCondition,
} from "@/types/product";
