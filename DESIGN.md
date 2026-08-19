# STUDENT360 — DESIGN SYSTEM SPECIFICATION

> **Tagline:** “Hồ sơ học sinh · Ghi nhận mỗi ngày · Hiểu từng em”  
> **Philosophy:** Modern Minimalist Educational Workbench for Teachers. High utility, zero friction, maximum legibility.

---

## 1. Product Personality & Values

- **Teacher Workbench:** Built for real-time classroom operation. Every frequent action takes ≤ 2 clicks.
- **Educational Professional:** Clean, structured, dignified. Not childish, yet warm and encouraging.
- **Local-First & Private:** Local SQLite persistence with strict privacy boundaries before AI processing.
- **Anti-Slop Craftsmanship:** No arbitrary purple gradients, no nested card soup, no bloated vanity metrics. Every pixel has a purpose.

---

## 2. Design Tokens

### Colors (Light Theme Primary)
- **Primary Brand (Educational Blue):**
  - `primary-50`: `#EFF6FF`
  - `primary-100`: `#DBEAFE`
  - `primary-500`: `#3B82F6`
  - `primary-600`: `#2563EB` (Main Action Color)
  - `primary-700`: `#1D4ED8`
  - `primary-900`: `#1E3A8A`
- **Accent (FPT Warm Orange):**
  - `accent-50`: `#FFF7ED`
  - `accent-500`: `#F97316`
  - `accent-600`: `#EA580C`
- **Neutrals (Slate with subtle cool warmth):**
  - Background Canvas: `#F8FAFC`
  - Surface White: `#FFFFFF`
  - Surface Subdued: `#F1F5F9`
  - Border Subdued: `#E2E8F0`
  - Border Strong: `#CBD5E1`
  - Text Primary: `#0F172A`
  - Text Secondary: `#475569`
  - Text Muted: `#94A3B8`
- **Semantic Statuses:**
  - Success / Positive: `#10B981` (Emerald)
  - Warning / Attention: `#F59E0B` (Amber)
  - Critical / Absence: `#EF4444` (Rose)
  - Milestone / Progress: `#8B5CF6` (Violet)

### Typography
- **Font Stack:** Plus Jakarta Sans / Inter / system-ui fallback.
- **Scale:**
  - `text-xs`: 12px / 16px line-height (Badges, metadata)
  - `text-sm`: 14px / 20px line-height (Table text, forms, compact labels)
  - `text-base`: 16px / 24px line-height (Body copy, inputs)
  - `text-lg`: 18px / 28px line-height (Sub-headings, card titles)
  - `text-xl`: 20px / 28px line-height (Section headers)
  - `text-2xl`: 24px / 32px line-height (View titles)

### Spacing & Radii
- **Spacing Units:** 4px (1), 8px (2), 12px (3), 16px (4), 24px (6), 32px (8).
- **Radius Tokens:**
  - Controls & Buttons: `rounded-lg` (8px)
  - Badges & Pills: `rounded-full` (9999px)
  - Cards & Panels: `rounded-xl` (12px)
  - Large Modals / Drawers: `rounded-2xl` (16px)

### Shadows & Elevation
- `shadow-sm`: `0 1px 2px 0 rgb(0 0 0 / 0.05)` (Default cards)
- `shadow-md`: `0 4px 6px -1px rgb(0 0 0 / 0.07)` (Dropdowns, active items)
- `shadow-lg`: `0 10px 15px -3px rgb(0 0 0 / 0.1)` (Modals, Drawers)

---

## 3. Component Guidelines

### Buttons & Interactive Controls
- Primary: Solid `bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2 rounded-lg`.
- Secondary: `bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium px-4 py-2 rounded-lg`.
- Danger: `bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg`.
- Touch target: Minimum 44px on mobile/touch interfaces.

### Tables & Grids
- Clean tabular rows with subtle hover `hover:bg-slate-50/80`.
- Sticky headers on scrollable containers.
- Checkbox columns for batch operations with prominent selection counter bar.

### Drawers & Modals
- Prefer slide-in side drawers for quick data entry without losing context.
- Use centered modal dialogs with clear confirmations for destructive actions (e.g., Bulk Delete, Database Restore).

---

## 4. Keyboard Shortcuts
- `/`: Open Global Smart Search.
- `N`: Open Quick Recording Drawer (Ghi nhận nhanh).
- `Esc`: Dismiss active modal, drawer, or dropdown.

---

## 5. Responsive Breakpoints
- `< 640px` (Mobile): Bottom navigation bar, stacked card items, full-screen sheets.
- `640px - 1024px` (Tablet): Collapsible sidebar, 2-column grids.
- `≥ 1024px` (Desktop): Fixed 240px left sidebar, high-density workbench area.
