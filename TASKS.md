# MobiPOS — Task List

Status key: `[ ]` pending, `[~]` in progress, `[x]` done. Phase gate: typecheck + lint + Expo Doctor after each phase.

## Phase 1 — Foundation: theme, navigation, database, shop setup, authentication — [x] DONE

### Setup
- [x] Phase 1 approved by user
- [x] Install Phase 1 dependencies: expo-sqlite, expo-secure-store, zustand, react-hook-form, zod, @hookform/resolvers (`npx @expo/agent-cli install ...`)
- [x] Install expo-image-picker, expo-file-system, expo-crypto (needed for shop-setup logo + PIN hashing)
- [x] Configure app.json: plugins (sqlite useSQLCipher, secure-store, image-picker, file-system, splash-screen, expo-router), icons/splash, permissions, runtimeVersion, package
- [x] Configure eas.json: development (dev client), preview (standalone APK), production profiles

### Design system & navigation
- [x] Theme: colors (deep teal #0F766E, emerald #10B981, dark slate #0F172A, off-white #F8FAFC), light/dark mode
- [x] UI primitives: Button, Input, Card, Badge, Spinner, ThemedView, ThemedText
- [x] Navigation: root layout with SQLiteProvider, auth group (login), tabs group (Home/Inventory/Sell/Sales/More) with guards

### Database foundation
- [x] SQLite connection helper (WAL mode, foreign_keys ON)
- [x] Migration runner (`PRAGMA user_version`) with schema v1: shop_settings, users, audit_logs
- [x] Repository layer: shop settings, users, audit log (parameterized queries)
- [x] Money as integer minor units (paise) helper functions
- [x] PIN hashing via expo-crypto (salted SHA-256 + key stretching), never plaintext

### Shop setup & authentication (Phase 1 core)
- [x] Shop onboarding flow: name, logo (camera/gallery), owner, address, phone, WhatsApp, PIN, currency (PKR), warranty policy, receipt footer
- [x] Persist settings to SQLite
- [x] PIN login; admin & cashier roles; Secure Store ready for secrets
- [x] Retry limits (5 failed attempts → 15 min lockout), audit log for login attempts
- [x] First-launch detection: shop-setup shown when settings missing; login when shop configured

### Verification
- [x] `npx tsc --noEmit` passes (no new errors)
- [x] `npx expo lint` passes (0 errors, 0 warnings)
- [x] `npx @expo/agent-cli doctor` passes 20/20
- [x] Phase 1 complete — ready for Phase 2 approval

## Phase 2 — Categories, products, inventory
- [ ] Present Phase 2 for approval (after Phase 1 done — see below)
- [ ] Categories CRUD + archive + default seed data
- [ ] Products CRUD with category-specific fields (mobile vs accessory)
- [ ] Product images: camera/gallery via expo-image-picker, app-managed file storage
- [ ] Search, filter, sort, archive/restore, restock; inventory list/cards
- [ ] Stock movement records (purchases, sales, returns, damage, adjustments)
- [ ] Negative-stock prevention; preserve historical purchase costs
- [ ] Verification: typecheck, lint, doctor

## Phase 3 — Selling page & point of sale — [x] DONE
- [x] Present Phase 3 for approval
- [x] Product search (name/model/brand/SKU/barcode) with picture, price, stock
- [x] Quick single sale + multi-product cart
- [x] Quantity, selling price, discount, notes; customer details (anonymous cash OK, credit requires ID)
- [x] Payments: cash, Easypaisa, JazzCash, bank transfer, card, credit/Udhaar (partial & mixed)
- [x] Atomic sale transaction: invoice number, stock decrement, customer/payment details, profit
- [x] Duplicate-sale prevention (submission lock)
- [x] Verification: typecheck, lint, doctor

## Phase 4 — Receipts, printing, sharing, sales history — [x] DONE
- [x] Present Phase 4 for approval
- [x] PDF receipt generation (expo-print): shop info, invoice, items, totals, payment, balance, warranty, thank-you, IMEI/serial; no buying prices
- [x] Receipt layouts: A4 invoice + 58mm/80mm thermal
- [x] Receipt preview: print, save PDF, share, back to dashboard
- [x] WhatsApp share dialog post-sale; +92 normalization; WhatsApp Business; fallbacks
- [x] Sales history: filters, open details, regenerate receipt, re-share
- [x] Verification: typecheck, lint, doctor

## Phase 5 — Customers, suppliers, purchases, expenses, reports
- [ ] Present Phase 5 for approval
- [ ] Customer management + Khata/Udhaar ledger, partial payments, settle invoices
- [ ] Supplier management + purchases + restocking with historical costs
- [ ] Expense module with categories + receipt images; net-profit inclusion
- [ ] Returns/refunds/exchanges/warranty; resale-condition rules; reversal records
- [ ] Reports: daily/weekly/monthly/yearly/custom; COGS from historical cost; gross/net profit; best-sellers; low stock; payment methods; outstanding balances
- [ ] PDF + CSV export; admin-only financial reports
- [ ] Verification: typecheck, lint, doctor

## Phase 6 — Security, backup/restore, testing, polish
- [ ] Present Phase 6 for approval
- [ ] Encrypted backup/restore (DB, images, logo, settings); user-chosen export location; integrity validation; safety backup before restore
- [ ] Permission enforcement audit (admin vs cashier) in data layer
- [ ] Unit tests: financial calcs, migrations, negative-stock, duplicate-sale, role permissions, receipt confidentiality
- [ ] UI polish: empty/error/loading states, Urdu-ready string structure
- [ ] README: setup, development, testing, backup, deployment
- [ ] Final: typecheck, lint, doctor; Phase 6 complete

## Blocked / decisions needed
- None yet
