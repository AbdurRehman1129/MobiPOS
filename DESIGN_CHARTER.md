# MobiPOS — UI/UX Design Charter

**Permanent reference for all current and future development phases.**
Applies to every screen, component, token, and interaction in `src/app/`, `src/components/`, and `src/theme/`.

---

## 1. Vision

MobiPOS is a **premium, offline-first Android point-of-sale and inventory management system** for mobile phone and electronics shops in Pakistan.

Primary tasks:
1. Finding products fast (search + barcode)
2. Completing sales quickly (one-handed, counter-height operation)
3. Managing inventory (stock, categories, low-stock alerts)
4. Printing and sharing receipts (expo-print / expo-sharing)
5. Tracking customer balances (Khata / Udhaar ledger)
6. Reviewing business performance (reports dashboard)

**Design priority order:** real business data > fast workflows > visual clarity > decoration.

---

## 2. Brand palette (locked)

| Role | Value | Usage |
|------|-------|-------|
| Deep teal (brand) | `#0F766E` | Primary actions, active states, brand surfaces |
| Emerald | `#10B981` | Success, positive outcomes, "paid" states |
| Dark slate | `#0F172A` | Surface backgrounds, strong text, headers |
| Off-white | `#F8FAFC` | Page backgrounds, light-mode canvas |

Supporting (derived, not new brand colors):
- Slate scale `#F1F5F9` … `#020617` for surfaces, borders, text hierarchy
- Semantic: error `#EF4444`, warning `#F59E0B`, info `#0F766E`

**Rule:** No additional brand hues. Every color in every screen must come from `src/theme/tokens.ts` via `theme.colors`. Hardcoded hex values in `StyleSheet` are prohibited (see §11).

---

## 3. Typography

Establish a **modular, distinguishable scale**. Screen titles, section titles, labels, body, captions, and money values must each occupy a distinct step — no two adjacent levels within 2px of each other.

- **Display / screen title:** large, bold, tight letter-spacing (e.g. `h1` ~26–28px)
- **Section title:** smaller than screen title, semibold (e.g. `h2` ~20–22px)
- **Body:** 15–16px, medium weight, comfortable line-height
- **Label / form label:** 12–14px, semibold, letter-spaced, uppercase only where the token defines it (not applied ad hoc)
- **Caption / metadata:** 11–12px, medium, muted
- **Money:** tabular numerals, bold, brand or slate color; never smaller than caption

**Rule:** `ThemedText` variants (`title`, `heading`, `body`, `label`, `caption`, `captionSmall`) must map to the token scale in `src/theme/tokens.ts`. Screens must not hardcode `fontSize`. Dynamic type sizing must be supported where the platform allows.

---

## 4. Spacing & layout

- Base grid: **8px** (`Spacing` scale: xs=4, sm=8, md=12, lg=16, xl=20, xxl=24, xxxl=32)
- Page horizontal padding: **20px** (consistent across all screens)
- Section vertical separation: **16–24px**
- Touch target minimum: **44×44px** (Android one-handed reachability)
- Inter-element gap inside a row: **8–12px**

**Rule:** Prefer `ThemedView` spacing shorthands (`px`, `py`, `mt`, `mb`, …) backed by the `Spacing` scale. Avoid magic numbers in `StyleSheet`. Predictable vertical rhythm is mandatory; screens must not drift by 1–2px between sections.

---

## 5. Layout geometry (what to build / what to ban)

**Build:**
- Single-column scrolling content with clear section dividers (hairline borders, not cards)
- Sticky checkout bar on the Sell screen — "Complete Sale" always reachable, never scrolled off
- Primary action per screen visually dominant; secondary actions quieter (outline/ghost)
- Stat tiles that present real data with a single accent tint, not emoji bubbles
- Inline stock steppers (+/− with a typed quantity fallback) — never `Alert.prompt` for frequent tasks

**Ban (generic AI-generated / template tells):**
- Unnecessary nested cards (one bordered card per section = card soup)
- Excessive rounded containers (everything `borderRadius: 24` or `full`)
- Decorative statistics (emoji inside colored squares)
- Excessive gradients, glows, glossy blobs, purple/pink brand departures
- Meaningless animations (pulsing elements, entrance fades on static content)
- Nonfunctional buttons (buttons that do nothing or open stubs)
- Emoji as iconography (📦📱⚠️✅🔒…) — replace with a professional, consistent icon system

---

## 6. Icons (no emoji)

The project previously removed lucide-react-native due to an RNSVG native crash. A replacement icon strategy must be adopted that does **not** depend on unlinked native modules:

- Prefer **text-based vector icons** bundled as local SVG/assets, or a lightweight icon font, verified on the existing development APK
- One icon per semantic action (search, cart, receipt, customer, supplier, category, stock, alert, archive, delete, share, print, scanner)
- Icons sized consistently (20–24px for action icons, 28–36px for empty-state illustrations)
- Empty states use a single, brand-aligned illustration — not a rotating emoji

---

## 7. Light & dark themes

Both themes must be **fully realized**, not afterthoughts:

| Token | Light | Dark |
|-------|-------|------|
| Background | `#F8FAFC` (off-white) | `#0F172A` (dark slate) |
| Surface | `#FFFFFF` | `#1E293B` / slate-900 |
| Border | slate-200 | slate-800 |
| Text | slate-900 | slate-50 |
| Brand | `#0F766E` teal | `#10B981` emerald (retains contrast on dark) |

**Rule:** Every color in every component/screen must reference `theme.colors.*`. No hardcoded light-mode hex (`#FEF2F2`, `#F1F5F9`, `#CBD5E1`, `#E2E8F0`…) may appear in `StyleSheet` or component props. Dark theme parity is a correctness requirement, not a polish option.

---

## 8. Interactions & motion

- **Press feedback:** Reanimated spring scale-down (0.92 → 1) on all primary CTAs via `AnimatedButton`; hapticsLight on confirm/destructive actions
- **Loading states:** Skeletons shaped like the actual content (not arbitrary bars); spinners only for full-page loads
- **Transitions:** Subtle fade/slide for modals and screen pushes; no entrance animations on static lists
- **Disabled states:** opacity 0.5 + `disabled={true}`; never visually active but nonfunctional
- **Toast:** transient, non-blocking confirmations for save/delete actions

**Rule:** Motion must serve a purpose (state change, feedback, direction). Decorative or meaningless animation is prohibited.

---

## 9. Accessibility

- Minimum touch target **44×44px** with `hitSlop` on all pressables
- Accessibility labels/roles on every button, icon button, and form field
- Color is never the sole signal for status (stock status, payment status, errors must carry text or icon)
- Error messages are descriptive and actionable; never just "Failed"
- PIN/login flows must not reveal default credentials in hint text

---

## 10. POS-specific workflow requirements

### Sell screen (primary workflow)
- **Sticky checkout bar:** "Complete Sale" visible at all times while cart has items
- **Barcode scanner entry point:** `expo-camera` is installed — scanner must be reachable from Sell, not search-only
- **Inline quantity controls:** stepper + numeric fallback; no `Alert.prompt` for stock changes
- **Cart persistence:** draft cart survives tab switches and accidental navigation
- **Customer details:** collapsed/conditional for cash sales; required and prominent for credit/Udhaar
- **Udhaar/credit:** treated as a first-class payment state, visually distinct, not hidden in a collapsible section

### Inventory
- Low-stock / out-of-stock surfaced on the dashboard and inventory hub (not buried)
- Stock adjustment via inline stepper, not system alerts

### Data safety
- Backup/restore: safety backup taken automatically before any restore; integrity validation (`PRAGMA integrity_check` + `foreign_key_check`) before swap; automatic rollback on failure; admin-only
- Restore must never silently overwrite; user must confirm destructive replacement

---

## 11. Implementation rules (non-negotiable)

All rules from `CLAUDE.md` remain in force and are restated here for UI work:

1. **Theme-first coloring:** All colors from `theme.colors`. Zero hardcoded hex in component `StyleSheet`.
2. **Token-first spacing:** All padding/margin/gap from `Spacing` scale via `ThemedView` shorthands.
3. **Type-scale-first text:** All text sizes from `Typography` tokens via `ThemedText` variants.
4. **No new native dependencies:** Do not introduce `react-native-svg` or other unlinked native modules without EAS cloud build approval.
5. **Preserve functionality, security, DB integrity, and role-based access control:** UI changes must not weaken `requireAdmin`/`requireRole` enforcement, PIN auth, or SQLite transaction boundaries.
6. **Offline-first:** All core business data stays local in SQLite. No paid APIs, Firebase, Supabase, or external servers for core features.
7. **Money:** integer minor units (paise); formatted consistently via `formatMoney`/`toMinorUnits`/`fromMinorUnits`.

---

## 12. Review checklist (apply to every PR / screen change)

Before marking any UI task complete:

- [ ] All colors reference `theme.colors` (no hardcoded hex) — verified in both light and dark
- [ ] All spacing uses the `Spacing` scale / `ThemedView` shorthands
- [ ] All text uses `ThemedText` variants mapped to `Typography` tokens
- [ ] No emoji used as icons or illustrations
- [ ] No nested card soup; sections use dividers + headers, cards only for elevated primary containers
- [ ] Touch targets ≥ 44×44px with `hitSlop`
- [ ] Accessibility labels on all interactive elements
- [ ] Sticky checkout bar present on Sell (if cart-related)
- [ ] No nonfunctional buttons or stub actions
- [ ] Meaningful animation only (press feedback, state transitions, purposeful skeletons)
- [ ] `npx tsc --noEmit` passes
- [ ] `npx expo lint` passes with 0 errors
- [ ] `npx @expo/agent-cli doctor` passes
- [ ] Dark theme inspected on-device or via emulator dark mode

---

## 13. Enforcement

This charter is the single source of truth for MobiPOS visual and interaction design. When `tokens.ts`, `theme/index.ts`, or any shared component changes, this document must be reviewed for consistency. All future screens (backup, settings, PIN, biometric, reports, receipts, shop setup) must conform before merge.

**Do not modify existing screens' visual design until the redesign plan derived from this charter is approved.** Functionality, security, and database behavior are preserved during any visual rework.
