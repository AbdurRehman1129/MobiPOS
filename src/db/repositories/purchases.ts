/**
 * Repository for purchases — stock in from suppliers.
 * createPurchase runs entirely inside a single SQLite transaction so stock
 * increment, purchase items, payments, and the audit log all succeed or fail
 * together.
 */

import { randomUUID } from "expo-crypto";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { createStockMovement } from "@/db/repositories/stock-movements";
import { requireAdmin } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export interface PurchaseItemInput {
  productId: string;
  serializedDeviceId?: string | null;
  quantity: number;
  unitCost: number; // minor units
}

export interface PurchaseInput {
  supplierId: string;
  userId: string;
  items: PurchaseItemInput[];
  discount?: number; // minor units
  notes?: string | null;
}

export interface Purchase {
  id: string;
  referenceNumber: string;
  supplierId: string;
  userId: string;
  subtotal: number;
  discount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  paymentMethod: string;
  paymentStatus: "paid" | "partial" | "credit";
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseWithItems extends Purchase {
  items: PurchaseItem[];
}

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  productId: string;
  serializedDeviceId: string | null;
  quantity: number;
  unitCost: number;
  totalCost: number;
  productName: string | null;
  productSku: string | null;
}

function mapPurchaseRow(row: Record<string, unknown>): Purchase {
  return {
    id: row.id as string,
    referenceNumber: row.reference_number as string,
    supplierId: row.supplier_id as string,
    userId: row.user_id as string,
    subtotal: (row.subtotal as number) ?? 0,
    discount: (row.discount as number) ?? 0,
    total: (row.total as number) ?? 0,
    amountPaid: (row.amount_paid as number) ?? 0,
    amountDue: (row.amount_due as number) ?? 0,
    paymentMethod: row.payment_method as string,
    paymentStatus: row.payment_status as "paid" | "partial" | "credit",
    notes: (row.notes as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapPurchaseItemRow(row: Record<string, unknown>): PurchaseItem {
  return {
    id: row.id as string,
    purchaseId: row.purchase_id as string,
    productId: row.product_id as string,
    serializedDeviceId: (row.serialized_device_id as string) ?? null,
    quantity: (row.quantity as number) ?? 0,
    unitCost: (row.unit_cost as number) ?? 0,
    totalCost: (row.total_cost as number) ?? 0,
    productName: (row.product_name as string) ?? null,
    productSku: (row.product_sku as string) ?? null,
  };
}

/** Create a purchase atomically (admin only): reference, items, stock increment,
 * stock movements, audit log. */
export async function createPurchase(
  actor: Actor,
  input: PurchaseInput
): Promise<{
  purchaseId: string;
  referenceNumber: string;
}> {
  requireAdmin(actor, "createPurchase");
  if (!input.items || input.items.length === 0) {
    throw new Error("Purchase must have at least one item");
  }

  const db = await getDatabase();

  let result: { purchaseId: string; referenceNumber: string } | null = null;

  await db.withTransactionAsync(async () => {
    // --- Generate reference number: PUR-YYYYMMDD-SEQ ---
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const countRow = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM purchases WHERE reference_number LIKE ?`,
      `PUR-${today}-%`
    );
    const seq = ((countRow?.n ?? 0) + 1).toString().padStart(4, "0");
    const referenceNumber = `PUR-${today}-${seq}`;
    const now = new Date().toISOString();

    // --- Validate every item ---
    const validated: {
      productId: string;
      product: Record<string, unknown>;
      quantity: number;
      unitCost: number;
      totalCost: number;
      serializedDeviceId: string | null;
    }[] = [];

    let subtotal = 0;

    for (const item of input.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error(`Invalid quantity for product ${item.productId}`);
      }

      const product = await db.getFirstAsync<Record<string, unknown>>(
        `SELECT * FROM products WHERE id = ?`,
        item.productId
      );
      if (!product) throw new Error(`Product not found: ${item.productId}`);
      if ((product.is_archived as number) === 1) {
        throw new Error(`Product is archived: ${product.name}`);
      }

      let serializedDeviceId: string | null = item.serializedDeviceId ?? null;

      if ((product.is_serialized as number) === 1) {
        if (!serializedDeviceId) {
          throw new Error(`Serialized product requires a device: ${product.name}`);
        }
        const device = await db.getFirstAsync<Record<string, unknown>>(
          `SELECT * FROM serialized_devices WHERE id = ? AND product_id = ?`,
          serializedDeviceId,
          item.productId
        );
        if (!device) {
          throw new Error(`Selected device not found for product: ${product.name}`);
        }
      } else {
        // Accessory: ensure sufficient buying price context (no stock check needed for purchase)
      }

      const unitCost = item.unitCost;
      const totalCost = unitCost * item.quantity;
      subtotal += totalCost;

      validated.push({
        productId: item.productId,
        product,
        quantity: item.quantity,
        unitCost,
        totalCost,
        serializedDeviceId,
      });
    }

    const discount = Math.max(0, input.discount ?? 0);
    const total = Math.max(0, subtotal - discount);

    // Purchases are typically paid to supplier; track amount_paid/due
    const amountPaid = 0; // purchases start as credit/owed to supplier
    const amountDue = total;

    let paymentStatus: "paid" | "partial" | "credit";
    if (amountDue <= 0) {
      paymentStatus = "paid";
    } else if (amountPaid > 0) {
      paymentStatus = "partial";
    } else {
      paymentStatus = "credit";
    }

    const purchaseId = randomUUID();

    // --- Insert purchase ---
    await db.runAsync(
      `INSERT INTO purchases (
        id, reference_number, supplier_id, user_id, subtotal, discount, total,
        amount_paid, amount_due, payment_method, payment_status, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      purchaseId,
      referenceNumber,
      input.supplierId,
      input.userId,
      subtotal,
      discount,
      total,
      amountPaid,
      amountDue,
      "credit", // purchases default to credit until paid to supplier
      paymentStatus,
      input.notes ?? null,
      now,
      now
    );

    // --- Insert purchase items, increment stock, record movements ---
    for (const item of validated) {
      const itemId = randomUUID();
      const product = item.product;

      await db.runAsync(
        `INSERT INTO purchase_items (
          id, purchase_id, product_id, serialized_device_id, quantity,
          unit_cost, total_cost, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        purchaseId,
        item.productId,
        item.serializedDeviceId ?? null,
        item.quantity,
        item.unitCost,
        item.totalCost,
        now
      );

      const previousStock = (product.stock_quantity as number);
      const newStock = previousStock + item.quantity;

      await db.runAsync(
        `UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?`,
        newStock,
        now,
        item.productId
      );

      await createStockMovement({
        productId: item.productId,
        serializedDeviceId: item.serializedDeviceId ?? null,
        type: "purchase",
        quantity: item.quantity,
        previousStock,
        newStock,
        unitCost: item.unitCost,
        referenceType: "purchase",
        referenceId: purchaseId,
        notes: "Purchase",
      });

      // Mark serialized device as in_stock.
      if (item.serializedDeviceId) {
        await db.runAsync(
          `UPDATE serialized_devices SET stock_status = 'in_stock', updated_at = ? WHERE id = ?`,
          now,
          item.serializedDeviceId
        );
      }
    }

    // --- Audit log ---
    await db.runAsync(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(),
      input.userId,
      "purchase",
      "purchase",
      purchaseId,
      JSON.stringify({
        referenceNumber,
        total,
        paymentStatus,
        itemCount: validated.length,
      }),
      now
    );

    result = { purchaseId, referenceNumber };
  });

  if (!result) throw new Error("Purchase transaction did not complete");
  return result;
}

/** Get a purchase with its items. */
export async function getPurchase(id: string): Promise<PurchaseWithItems | null> {
  const db = await getDatabase();
  const purchaseRow = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM purchases WHERE id = ?`,
    id
  );
  if (!purchaseRow) return null;

  const purchase = mapPurchaseRow(purchaseRow);

  const itemRows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT pi.*, p.name AS product_name, p.sku AS product_sku
     FROM purchase_items pi
     LEFT JOIN products p ON pi.product_id = p.id
     WHERE pi.purchase_id = ?
     ORDER BY pi.created_at ASC`,
    id
  );

  return { ...purchase, items: itemRows.map(mapPurchaseItemRow) };
}

/** List purchases, newest first, with optional supplier filter. */
export async function listPurchases(supplierId?: string | null): Promise<Purchase[]> {
  const db = await getDatabase();
  if (supplierId) {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM purchases WHERE supplier_id = ? ORDER BY created_at DESC`,
      supplierId
    );
    return rows.map(mapPurchaseRow);
  }
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM purchases ORDER BY created_at DESC`
  );
  return rows.map(mapPurchaseRow);
}

/** Update payment status and amounts for a purchase (admin only). */
export async function updatePurchasePayment(
  actor: Actor,
  id: string,
  amountPaid: number,
  paymentMethod: string,
  paymentStatus: "paid" | "partial" | "credit"
): Promise<void> {
  requireAdmin(actor, "updatePurchasePayment");
  const db = await getDatabase();
  const now = new Date().toISOString();
  const purchase = await db.getFirstAsync<{ total: number }>(
    `SELECT total FROM purchases WHERE id = ?`,
    id
  );
  if (!purchase) throw new Error("Purchase not found");
  const amountDue = Math.max(0, purchase.total - amountPaid);

  await db.runAsync(
    `UPDATE purchases SET amount_paid = ?, amount_due = ?, payment_method = ?, payment_status = ?, updated_at = ? WHERE id = ?`,
    amountPaid,
    amountDue,
    paymentMethod,
    paymentStatus,
    now,
    id
  );
}
