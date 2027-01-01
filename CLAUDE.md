# MobiPOS — Claude Code Project Instructions

**MobiPOS** — Mobile Shop Management & Point of Sale. Tagline: "Manage Smart. Sell Better."
Offline-first Expo/React Native POS for mobile phone & accessories shops in Pakistan.

## Environment & stack (locked)
- **Expo SDK 58** (`expo ~58.1.5`), React Native 0.88.2, React 19.3, TypeScript 6 (strict mode)
- Expo Router — file-based routing in `src/app/`, `typedRoutes: true`
- State: **Zustand**; Forms: **React Hook Form + Zod**; Icons: **lucide-react-native**
- Local DB: **expo-sqlite** (SQLite, WAL mode, `PRAGMA user_version` migrations); secrets: **expo-secure-store**
- Media/files: **expo-image-picker**, **expo-print** (PDF receipts), **expo-sharing**, **expo-file-system**, **expo-linking**
- No bun on this machine (use `npx`/`npm`); no Android SDK/tools locally — EAS cloud builds only
- CNG project: `android/` and `ios/` must never be created or edited by hand

## Core rules (from project spec)
1. **Offline-first**: all core business data stored locally in SQLite. No paid APIs, Firebase, Supabase, external servers, or internet required for core features. NVIDIA API is dev-only and must never be integrated.
2. **Money**: store monetary values as integer minor currency units (paise) to avoid float errors. Never put buying prices, margins, or supplier info on customer receipts.
3. **Transactions**: sales, returns, and stock mutations use atomic SQLite transactions (`db.withTransactionAsync`). Parameterized queries only — no string interpolation in SQL.
4. **Migrations**: versioned via `PRAGMA user_version`, run in `SQLiteProvider` `onInit`. Never silently overwrite historical purchase costs or delete completed transactions (use reversals/adjustments + audit trail).
5. **Security**: admin + cashier roles, PIN auth, optional biometric via Secure Store, retry limits, auto-lock. Enforce permissions in services/repositories, not just UI hiding. No hardcoded keys/credentials.
6. **UI**: deep teal (#0F766E), emerald (#10B981), dark slate (#0F172A), off-white (#F8FAFC); Lucide icons; light/dark mode; bottom tabs Home/Inventory/Sell/Sales/More.
7. **Routes**: screens only in `src/app/`; components/hooks/utils/services live outside `src/app/`.

## Verification (run before declaring any task done)
- `npx tsc --noEmit` — TypeScript check
- `npx expo lint` — lint
- `npx @expo/agent-cli doctor` — Expo Doctor (before any build request)
- EAS builds require explicit user approval. Do not initiate `eas build` without it.

## Standard commands
- Dev server: `npx expo start --dev-client`
- Typecheck: `npx tsc --noEmit`
- Lint: `npx expo lint`
- Doctor: `npx @expo/agent-cli doctor`
- EAS dev build (needs approval): `npx eas-cli@latest build --platform android --profile development`

## Branch & commit
- Work on feature branches off `main`; `master` is the current starting branch.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
