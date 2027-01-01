# MobiPOS Development Plan

**Project**: MobiPOS — Mobile Shop Management & Point of Sale ("Manage Smart. Sell Better.")
**Target platform**: Android (development client + standalone APK via EAS cloud builds)
**Stack**: Expo SDK 58, React Native 0.88.2, React 19.3, TypeScript 6 (strict), Expo Router, SQLite, Zustand, React Hook Form, Zod, Lucide icons

## Core principles
- Offline-first; all essential data in local SQLite; no paid APIs/external servers for core features
- Integer minor currency units (paise) for all money; atomic SQLite transactions for sales/returns/stock
- Versioned migrations (`PRAGMA user_version`); audit trail for all sensitive operations
- Role-based access (admin/cashier) enforced in data layer, not just UI; PIN + optional biometric auth
- Deep teal/emerald/dark-slate/off-white theme; light/dark mode; bottom tabs: Home, Inventory, Sell, Sales, More

## Dependency plan (installed via `npx @expo/agent-cli install`)

Phase 1 (architecture, DB, shop setup, auth):
- `expo-sqlite` — local database
- `expo-secure-store` — PIN, secrets, optional biometric-gated storage
- `zustand` — global state
- `react-hook-form` + `zod` + `@hookform/resolvers` — form validation

Phase 2 (categories, products, inventory):
- `expo-image-picker` — camera/gallery product photos
- `expo-file-system` — persistent app-managed image storage

Phase 3 (selling, checkout, payments):
- (no new deps beyond image-picker/file-system)

Phase 4 (PDF receipts, printing, sharing, sales history):
- `expo-print` — PDF receipt generation (`Print.printToFileAsync`)
- `expo-sharing` — WhatsApp/app sharing
- `expo-linking` — WhatsApp deep links

Phase 5 (customers, suppliers, purchases, expenses, reports):
- (no new deps)

Phase 6 (security, backup/restore, testing, polish):
- (no new deps)

Already installed in SDK 58 starter: `expo-router`, `expo-constants`, `expo-device`, `expo-linking`, `expo-dev-client`, `expo-splash-screen`, `expo-status-bar`, `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `react-native-reanimated`, `expo-glass-effect`, `expo-image`.

## Development phases

### Phase 1 — Foundation: theme, navigation, database, shop setup, authentication
- Project docs (CLAUDE.md, DEVELOPMENT_PLAN.md, TASKS.md)
- Install Phase 1 dependencies; update app.json/eas.json (plugins, runtimeVersion, icons)
- Design system: colors, typography, spacing, dark mode, reusable UI primitives (button, input, card, dialog)
- Navigation: auth stack + bottom tabs (Home, Inventory, Sell, Sales, More) with modals
- Database layer: SQLiteProvider, connection helper, migration runner (`PRAGMA user_version`), schema v1 (shop_settings, users, audit_logs), repository pattern
- Shop onboarding: shop name, logo, owner, address, phone, WhatsApp, PIN, currency (PKR default), warranty policy, receipt footer; persistent settings
- Authentication: PIN login/sign-up, admin & cashier roles, Secure Store, retry limits, auto-lock
- Verification: typecheck, lint, Expo Doctor

### Phase 2 — Categories, products, inventory
- Categories CRUD + archive; default category list seeded (mobiles, handsfree, chargers, cables, memory cards, power banks, covers, screen protectors, smartwatches, spare parts, etc.)
- Products CRUD with category-specific fields (mobile: IMEI, serial, RAM, storage, color, condition, PTA; accessories: generic fields)
- Product images via camera/gallery, stored in app-managed file-system storage
- Search, filter, sort, archive/restore, restock; inventory cards/list; stock movement records
- Negative-stock prevention; historical purchase cost preservation (weighted-average for accessories, per-unit cost for serialized phones)

### Phase 3 — Selling page & point of sale
- Product search by name/model/brand/SKU/barcode with picture, price, stock
- Quick single-product sale and multi-product cart
- Quantity, selling price, discount, notes; customer details (name, phone, optional address); anonymous walk-in allowed for cash, required for credit
- Payment methods: cash, Easypaisa, JazzCash, bank transfer, card, credit/Udhaar (partial & mixed)
- Atomic transaction: invoice number, stock decrement, customer/payment details, profit calc; duplicate-sale prevention (submission lock)
- Receipt data model (buying prices never on receipt)

### Phase 4 — Receipts, printing, sharing, sales history
- PDF receipt: shop logo/name/address, invoice, date/time, customer, items, totals, payment method, balance, warranty, thank-you message, IMEI/serial where applicable; A4 + 58mm/80mm thermal layouts
- Receipt preview: print (expo-print), save PDF, share (WhatsApp/other), back to dashboard
- WhatsApp share dialog post-sale; +92 normalization; WhatsApp/WhatsApp Business; invalid-number and not-installed handling
- Sales history: filters (date, invoice, customer, product, payment method, status); open, view, regenerate receipt, re-share

### Phase 5 — Customers, suppliers, purchases, expenses, reports
- Customer Khata/Udhaar ledger: outstanding balances, partial payments, settle invoices, payment history
- Supplier management + purchase recording with buying prices, payment status, restocking
- Expense module: rent, electricity, salaries, transport, repairs, packaging, misc (+ receipt image)
- Reports: daily/weekly/monthly/yearly/custom; COGS from historical sale cost; gross/net profit; best-sellers; low stock; payment methods; outstanding balances; PDF + CSV export
- Returns/refunds/exchanges/warranty claims; resale-condition stock rules; reversal records

### Phase 6 — Security, backup/restore, testing, polish
- Encrypted backup/restore: DB + images + logo + settings; export to user-chosen location; integrity validation; safety backup before restore
- Admin/cashier permission enforcement audit; biometric opt-in; auto-lock
- Unit tests for financial calculations, migrations, negative-stock, duplicate-sale prevention, role permissions, receipt confidentiality
- Typecheck, lint, Expo Doctor; UI polish, empty/error/loading states; Urdu-ready string structure
- README with setup/dev/test/build/deploy instructions

## Deliverables
- Complete Expo project with functional screens, persistent SQLite storage, secure business logic, branding, tests, documentation
- EAS profiles: development (dev-client APK), preview (standalone APK), production (distribution)
- `npx expo start --dev-client` for live dev; `npx eas-cli@latest build --platform android --profile development|preview` for cloud builds (user approval required)
