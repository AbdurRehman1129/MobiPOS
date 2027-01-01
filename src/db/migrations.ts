/**
 * Database schema migrations for MobiPOS.
 * Version is tracked via PRAGMA user_version. Each migration block is idempotent
 * and runs inside a transaction. Never silently overwrite historical data.
 */

import * as SQLite from "expo-sqlite";
import * as Crypto from 'expo-crypto';
import { hashPin } from "@/lib/pin";

export const SCHEMA_VERSION = 4;

export const MIGRATIONS: Record<number, string[]> = {
  1: [
    // Shop settings — single row, holds the shop configuration
    `
    CREATE TABLE IF NOT EXISTS shop_settings (
      id TEXT PRIMARY KEY NOT NULL CHECK (id = 'single'),
      shop_name TEXT NOT NULL DEFAULT 'MobiPOS',
      owner_name TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'PKR',
      warranty_policy TEXT NOT NULL DEFAULT '',
      receipt_footer TEXT NOT NULL DEFAULT 'Thank you for shopping with us!',
      logo_uri TEXT,
      admin_pin_hash TEXT,
      auto_lock_minutes INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    // Users — admin and cashier roles with PIN auth
    `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      username TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
      pin_hash TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    // Audit log — append-only, never silently modified
    `
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    `,
    // Indexes for performance
    `CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);`,
    `CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);`,
    `CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);`,
  ],

  // Phase 2: inventory schema
  2: [
    // Product categories
    `
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      is_archived INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);`,
    `CREATE INDEX IF NOT EXISTS idx_categories_archived ON categories(is_archived);`,
    // Products
    `
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT REFERENCES categories(id),
      name TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      description TEXT,
      sku TEXT UNIQUE,
      barcode TEXT UNIQUE,
      buying_price INTEGER, -- minor units, confidential
      selling_price INTEGER NOT NULL, -- minor units
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      min_stock_alert INTEGER NOT NULL DEFAULT 0,
      supplier TEXT,
      purchase_date TEXT,
      warranty TEXT,
      notes TEXT,
      image_uri TEXT,
      is_serialized INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);`,
    `CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);`,
    `CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);`,
    `CREATE INDEX IF NOT EXISTS idx_products_archived ON products(is_archived);`,
    // Serialized devices (mobile phones with IMEI/serial)
    `
    CREATE TABLE IF NOT EXISTS serialized_devices (
      id TEXT PRIMARY KEY NOT NULL,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      imei_1 TEXT,
      imei_2 TEXT,
      serial_number TEXT,
      ram TEXT,
      storage TEXT,
      color TEXT,
      condition TEXT,
      pta_approved INTEGER DEFAULT 0,
      stock_status TEXT NOT NULL DEFAULT 'in_stock',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_serialized_product ON serialized_devices(product_id);`,
    `CREATE INDEX IF NOT EXISTS idx_serialized_imei1 ON serialized_devices(imei_1);`,
    `CREATE INDEX IF NOT EXISTS idx_serialized_serial ON serialized_devices(serial_number);`,
    // Stock movements — audit trail for every stock change
    `
    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY NOT NULL,
      product_id TEXT NOT NULL REFERENCES products(id),
      serialized_device_id TEXT REFERENCES serialized_devices(id),
      type TEXT NOT NULL CHECK (type IN ('purchase','sale','return','damage','adjustment')),
      quantity INTEGER NOT NULL,
      previous_stock INTEGER NOT NULL,
      new_stock INTEGER NOT NULL,
      unit_cost INTEGER, -- minor units, buying price at time of movement
      reference_type TEXT,
      reference_id TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);`,
    `CREATE INDEX IF NOT EXISTS idx_stock_movements_type ON stock_movements(type);`,
    `CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON stock_movements(created_at);`,
  ],

  // Phase 3: selling / point of sale schema
  3: [
    // Customers (Khata / Udhaar ledger parties)
    `
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);`,
    `CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);`,
    // Sales / invoices — audit trail for every transaction
    `
    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY NOT NULL,
      invoice_number TEXT NOT NULL UNIQUE,
      customer_id TEXT REFERENCES customers(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      subtotal INTEGER NOT NULL DEFAULT 0,
      discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL DEFAULT 0,
      amount_due INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL CHECK (payment_status IN ('paid','partial','credit')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_sales_invoice ON sales(invoice_number);`,
    `CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);`,
    `CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);`,
    // Sale items — line items within an invoice; buying prices never stored here
    `
    CREATE TABLE IF NOT EXISTS sale_items (
      id TEXT PRIMARY KEY NOT NULL,
      sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      serialized_device_id TEXT REFERENCES serialized_devices(id),
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);`,
    `CREATE INDEX IF NOT EXISTS idx_sale_items_product ON sale_items(product_id);`,
    // Payments — one or more per sale (split/mixed payments supported)
    `
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY NOT NULL,
      sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      method TEXT NOT NULL CHECK (method IN ('cash','easypaisa','jazzcash','bank_transfer','card','credit')),
      amount INTEGER NOT NULL,
      reference TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_payments_sale ON payments(sale_id);`,
  ],

  // Phase 5: customers ledger, suppliers, purchases, expenses
  4: [
    // Suppliers — parties we buy inventory from
    `
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      contact_person TEXT,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name);`,
    `CREATE INDEX IF NOT EXISTS idx_suppliers_phone ON suppliers(phone);`,
    `CREATE INDEX IF NOT EXISTS idx_suppliers_archived ON suppliers(is_archived);`,
    // Purchases — stock in from suppliers
    `
    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY NOT NULL,
      reference_number TEXT NOT NULL UNIQUE,
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      subtotal INTEGER NOT NULL DEFAULT 0,
      discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL DEFAULT 0,
      amount_due INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL CHECK (payment_status IN ('paid','partial','credit')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_purchases_reference ON purchases(reference_number);`,
    `CREATE INDEX IF NOT EXISTS idx_purchases_supplier ON purchases(supplier_id);`,
    `CREATE INDEX IF NOT EXISTS idx_purchases_created_at ON purchases(created_at);`,
    // Purchase items — line items within a purchase order
    `
    CREATE TABLE IF NOT EXISTS purchase_items (
      id TEXT PRIMARY KEY NOT NULL,
      purchase_id TEXT NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      serialized_device_id TEXT REFERENCES serialized_devices(id),
      quantity INTEGER NOT NULL,
      unit_cost INTEGER NOT NULL,
      total_cost INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase ON purchase_items(purchase_id);`,
    `CREATE INDEX IF NOT EXISTS idx_purchase_items_product ON purchase_items(product_id);`,
    // Expenses — shop operating expenses
    `
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      description TEXT,
      expense_date TEXT NOT NULL,
      receipt_image_uri TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    `,
    `CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);`,
    `CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);`,
    `CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at);`,
  ],
};

/** Run pending migrations and return the new user_version. */
export async function migrate(db: SQLite.SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const current = row?.user_version ?? 0;

  if (current >= SCHEMA_VERSION) {
    return current;
  }

  await db.withTransactionAsync(async () => {
    for (let version = current + 1; version <= SCHEMA_VERSION; version++) {
      const statements = MIGRATIONS[version];
      if (!statements) continue;
      for (const sql of statements) {
        await db.execAsync(sql);
      }
      await db.runAsync(`PRAGMA user_version = ${version}`);
    }
  });

  const updated = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  return updated?.user_version ?? current;
}

/** Seed default data idempotently.
 *
 * Safe to call on every boot. Parent records (admin user) are created before any
 * dependent records (audit log) that reference them. Everything runs inside a
 * single transaction so an interrupted execution leaves no partial state.
 */
export async function seedDefaultData(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    // --- Admin user (parent of audit_logs) ---
    // Reuse the existing admin if one already exists; otherwise create it.
    // INSERT OR IGNORE on username would silently discard a freshly generated
    // UUID when the admin already exists, leaving audit_logs with a dangling
    // user_id. Resolve the actual id first so the FK always resolves.
    const existingAdmin = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM users WHERE username = 'admin' AND role = 'admin' LIMIT 1"
    );
    let adminId: string;
    if (existingAdmin) {
      adminId = existingAdmin.id;
    } else {
      adminId = Crypto.randomUUID();
      // Default admin user with a well-known first PIN that must be changed on first login.
      const defaultPinHash = await hashPin("1234");
      await db.runAsync(
        `INSERT INTO users (id, username, role, pin_hash, is_active) VALUES (?, ?, 'admin', ?, 1)`,
        adminId,
        "admin",
        defaultPinHash
      );
    }

    // --- Shop settings (single row, idempotent via id = 'single' CHECK) ---
    await db.runAsync(
      `INSERT OR IGNORE INTO shop_settings (id, shop_name, owner_name, currency) VALUES ('single', 'MobiPOS', 'Shop Owner', 'PKR')`
    );

    // --- Default categories (idempotent by name; no UNIQUE on name so we check first) ---
    // Default product categories for a mobile phone & accessories shop (Pakistan).
    const defaultCategories = [
      "Mobile Phones",
      "Handsfree",
      "Earphones",
      "Headphones",
      "Chargers",
      "USB Cables",
      "USB Flash Drives",
      "Memory Cards",
      "Mobile Batteries",
      "Battery Charging Strips",
      "Universal Battery Chargers",
      "Power Banks",
      "Mobile Covers",
      "Screen Protectors",
      "Bluetooth Devices",
      "Smartwatches",
      "Spare Parts",
      "Other Accessories",
    ];

    for (let i = 0; i < defaultCategories.length; i++) {
      const existing = await db.getFirstAsync<{ id: string }>(
        "SELECT id FROM categories WHERE name = ? LIMIT 1",
        defaultCategories[i]
      );
      if (!existing) {
        await db.runAsync(
          `INSERT INTO categories (id, name, sort_order) VALUES (?, ?, ?)`,
          Crypto.randomUUID(),
          defaultCategories[i],
          i
        );
      }
    }

    // --- Audit log (depends on users; adminId is guaranteed to exist here) ---
    await db.runAsync(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, metadata) VALUES (?, ?, 'seed', 'system', null, ?)`,
      Crypto.randomUUID(),
      adminId,
      JSON.stringify({ note: "Initial database seed with default categories" })
    );
  });
}

// hashPin is imported from @/lib/pin and used above for the default admin PIN.
