/**
 * Repository for sales (point-of-sale invoices).
 * createSale runs entirely inside a single SQLite transaction so stock
 * decrement, sale items, payments, and the audit log all succeed or fail
 * together. Negative stock is never allowed.
 */

import { randomUUID } from "expo-crypto";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { createStockMovement } from "@/db/repositories/stock-movements";
import { requireRole } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export interface SaleItemInput {
  productId: string;
  serializedDeviceId?: string | null;
  quantity: number;
  unitPrice: number; // minor units
}

export interface PaymentInput {
  method: "cash" | "easypaisa" | "jazzcash" | "bank_transfer" | "card" | "credit";
  amount: number; // minor units
  reference?: string | null;
}

export interface CreateSaleInput {
  customerId: string | null;
  userId: string;
  items: SaleItemInput[];
  payments: PaymentInput[];
  discount?: number; // minor units
  notes?: string | null;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  customerId: string | null;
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

export interface SaleWithItems extends Sale {
  items: SaleItem[];
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  serializedDeviceId: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  productName: string | null;
  productSku: string | null;
}

function mapSaleRow(row: Record<string, unknown>): Sale {
  return {
    id: row.id as string,
    invoiceNumber: row.invoice_number as string,
    customerId: (row.customer_id as string) ?? null,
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

function mapSaleItemRow(row: Record<string, unknown>): SaleItem {
  return {
    id: row.id as string,
    saleId: row.sale_id as string,
    productId: row.product_id as string,
    serializedDeviceId: (row.serialized_device_id as string) ?? null,
    quantity: (row.quantity as number) ?? 0,
    unitPrice: (row.unit_price as number) ?? 0,
    totalPrice: (row.total_price as number) ?? 0,
    productName: (row.product_name as string) ?? null,
    productSku: (row.product_sku as string) ?? null,
  };
}

/** Create a sale atomically (admin or cashier): invoice, items, stock decrement,
 * payments, audit log. */
export async function createSale(
  actor: Actor,
  input: CreateSaleInput
): Promise<{ saleId: string; invoiceNumber: string }> {
  requireRole(actor, ["admin", "cashier"], "createSale");
  if (!input.items || input.items.length === 0) {
    throw new Error("Sale must have at least one item");
  }

  const db = await getDatabase();

  let result: { saleId: string; invoiceNumber: string } | null = null;

  await db.withTransactionAsync(async () => {
    // --- Generate invoice number: INV-YYYYMMDD-SEQ ---
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const countRow = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM sales WHERE invoice_number LIKE ?`,
      `INV-${today}-%`
    );
    const seq = ((countRow?.n ?? 0) + 1).toString().padStart(4, "0");
    const invoiceNumber = `INV-${today}-${seq}`;
    const now = new Date().toISOString();

    // --- Validate stock & pricing for every item ---
    const validated: {
      productId: string;
      product: Record<string, unknown>;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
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
        // Serialized phone: must select a specific available device.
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
        if ((device.stock_status as string) !== "in_stock") {
          throw new Error(`Device is not available: ${device.imei_1 ?? device.serial_number}`);
        }
      } else {
        // Accessory: ensure sufficient on-hand stock.
        const stockQty = (product.stock_quantity as number);
        if (stockQty < item.quantity) {
          throw new Error(
            `Insufficient stock for ${product.name} (have ${stockQty}, need ${item.quantity})`
          );
        }
      }

      const unitPrice = item.unitPrice;
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;

      validated.push({
        productId: item.productId,
        product,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        serializedDeviceId,
      });
    }

    const discount = Math.max(0, input.discount ?? 0);
    const total = Math.max(0, subtotal - discount);

    // --- Payments ---
    const amountPaid = input.payments
      .filter((p) => p.method !== "credit")
      .reduce((sum, p) => sum + p.amount, 0);
    const amountDue = Math.max(0, total - amountPaid);

    let paymentStatus: "paid" | "partial" | "credit";
    if (amountDue <= 0) {
      paymentStatus = "paid";
    } else if (amountPaid > 0) {
      paymentStatus = "partial";
    } else {
      paymentStatus = "credit";
    }

    const primaryMethod =
      input.payments.find((p) => p.method !== "credit")?.method ??
      input.payments[0]?.method ??
      "cash";

    const saleId = randomUUID();

    // --- Insert sale ---
    await db.runAsync(
      `INSERT INTO sales (
        id, invoice_number, customer_id, user_id, subtotal, discount, total,
        amount_paid, amount_due, payment_method, payment_status, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      saleId,
      invoiceNumber,
      input.customerId ?? null,
      input.userId,
      subtotal,
      discount,
      total,
      amountPaid,
      amountDue,
      primaryMethod,
      paymentStatus,
      input.notes ?? null,
      now,
      now
    );

    // --- Insert sale items, decrement stock, record movements ---
    for (const item of validated) {
      const itemId = randomUUID();
      const product = item.product;

      await db.runAsync(
        `INSERT INTO sale_items (
          id, sale_id, product_id, serialized_device_id, quantity,
          unit_price, total_price, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        saleId,
        item.productId,
        item.serializedDeviceId ?? null,
        item.quantity,
        item.unitPrice,
        item.totalPrice,
        now
      );

      const previousStock = (product.stock_quantity as number);
      const newStock = previousStock - item.quantity;

      await db.runAsync(
        `UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?`,
        newStock,
        now,
        item.productId
      );

      await createStockMovement({
        productId: item.productId,
        serializedDeviceId: item.serializedDeviceId ?? null,
        type: "sale",
        quantity: item.quantity,
        previousStock,
        newStock,
        unitCost: (product.buying_price as number) ?? null,
        referenceType: "sale",
        referenceId: saleId,
        notes: "Sale",
      });

      // Mark serialized device as sold.
      if (item.serializedDeviceId) {
        await db.runAsync(
          `UPDATE serialized_devices SET stock_status = 'sold', updated_at = ? WHERE id = ?`,
          now,
          item.serializedDeviceId
        );
      }
    }

    // --- Insert payments ---
    for (const payment of input.payments) {
      if (!payment.amount || payment.amount <= 0) continue;
      await db.runAsync(
        `INSERT INTO payments (id, sale_id, method, amount, reference, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        randomUUID(),
        saleId,
        payment.method,
        payment.amount,
        payment.reference ?? null,
        now
      );
    }

    // --- Audit log ---
    await db.runAsync(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(),
      input.userId,
      "sale",
      "sale",
      saleId,
      JSON.stringify({
        invoiceNumber,
        total,
        paymentStatus,
        itemCount: validated.length,
      }),
      now
    );

    result = { saleId, invoiceNumber };
  });

  if (!result) throw new Error("Sale transaction did not complete");
  return result;
}

/** Get a sale with its items. */
export async function getSale(id: string): Promise<SaleWithItems | null> {
  const db = await getDatabase();
  const saleRow = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM sales WHERE id = ?`,
    id
  );
  if (!saleRow) return null;

  const sale = mapSaleRow(saleRow);

  const itemRows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT si.*, p.name AS product_name, p.sku AS product_sku
     FROM sale_items si
     LEFT JOIN products p ON si.product_id = p.id
     WHERE si.sale_id = ?
     ORDER BY si.created_at ASC`,
    id
  );

  return { ...sale, items: itemRows.map(mapSaleItemRow) };
}

/** List sales, newest first, with optional customer filter. */
export async function listSales(customerId?: string | null): Promise<Sale[]> {
  const db = await getDatabase();
  if (customerId) {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM sales WHERE customer_id = ? ORDER BY created_at DESC`,
      customerId
    );
    return rows.map(mapSaleRow);
  }
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM sales ORDER BY created_at DESC`
  );
  return rows.map(mapSaleRow);
}
