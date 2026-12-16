# AGENT.md — Project Rules, Architecture & Context

## 1. Project Identity
- **App Name:** MoniKu (Personal Money Tracker & Financial Management PWA)
- **Inspiration:** [Moni.id](https://moni.id/dashboard) — clean, high-density desktop analytics paired with a native-feeling, thumb-friendly mobile experience.
- **Primary Target Devices:**
  - **Mobile (Primary PWA Target):** iPhone 11 (`414×896` logical px, iOS Safari standalone PWA mode, notch + home indicator safe areas).
  - **Desktop / Laptop:** `1024px–1440px+` multi-column analytical dashboard with sidebar navigation.

---

## 2. Tech Stack & Environment
- **Framework:** Next.js (App Router) + React + TypeScript (`strict: true`)
- **Styling:** Tailwind CSS + CSS custom properties for Light/Dark theming and iOS safe areas
- **Icons & Charts:** `lucide-react` for UI icons, `recharts` for responsive analytics charts
- **Database:** SQLite (local-first, zero-config self-hosting) via ORM (Prisma or Drizzle — finalized and installed in Phase 2)
- **PWA:** Web App Manifest (`public/manifest.json`), iOS Apple Web App meta tags, custom Service Worker (`public/sw.js`) for offline shell & static caching
- **Runtime Notes (Windows Dev Environment):**
  - Node.js `v24.x` (`npm.cmd` / `npx.cmd` preferred in PowerShell if `.ps1` script execution is restricted).

---

## 3. Mandatory Coding & Formatting Rules

### A. Currency Formatting (`IDR`)
- All monetary values in the database MUST be stored as **integers** (representing whole Indonesian Rupiah, no floating-point decimals) to avoid rounding drift.
- Display formatting MUST follow Indonesian Rupiah conventions with **dot (`.`) thousand separators**:
  - Positive / Default: `Rp 150.000`
  - Expense (signed): `-Rp 150.000`
  - Income (signed): `+Rp 2.500.000`
  - Compact (charts / tight mobile cards): `Rp 1,5 jt` / `Rp 250 rb` (only where space is constrained; tooltips and detail views must show full `Rp 1.500.000`).
- Centralize all formatting in `src/lib/format.ts` (`formatIDR`, `formatCompactIDR`, `parseIDRInput`). Never hand-roll `toLocaleString` inline across components.

### B. Date & Time Rules
- Store timestamps in UTC ISO-8601 (`DATETIME` / ISO string) in the database; format and group for display in `Asia/Jakarta` (WIB, `UTC+7`) by default (configurable later if needed).
- Transaction feed grouping labels (Indonesian/English hybrid matching Moni-style UX):
  - Today → `"Hari Ini"`
  - Yesterday → `"Kemarin"`
  - Older → `"Senin, 14 Des 2026"`

### C. Accounting Integrity (Transfers vs. Income/Expense)
- **Internal Transfers (`type = 'transfer'`)** between owned wallets (e.g., `Bank BCA` → `GoPay`) MUST update source (`-amount`, plus optional admin fee if recorded) and destination (`+amount`) balances atomically inside a DB transaction.
- **Transfers MUST NEVER** count toward Monthly Income, Monthly Expense, Budget usage, or Cashflow charts.

### D. iOS Safari & iPhone 11 PWA Safe-Area Guidelines
- Root viewport meta MUST include `viewportFit: "cover"` (`viewport-fit=cover`).
- Apple PWA meta tags MUST include:
  - `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "MoniKu" }`
- Use CSS safe-area utility classes in `src/app/globals.css`:
  - Top header / sticky bars: `padding-top: env(safe-area-inset-top);`
  - Bottom navigation bar & floating drawers: `padding-bottom: calc(env(safe-area-inset-bottom) + 0.5rem);`
  - All interactive tap targets on mobile MUST be at least `44×44px` (Apple HIG) and inputs MUST use `font-size >= 16px` (`text-base`) to prevent iOS Safari auto-zoom on focus.
  - Use `100dvh` (`min-h-dvh`) instead of `100vh` to avoid iOS Safari address bar / standalone viewport height jumps.
  - Numeric quick-entry inputs MUST use `inputMode="numeric"` (or custom thumb keypad) for instant numeric keyboard access.

### E. Security & Webhook Rules
- `POST /api/webhook/transaction` MUST require `Authorization: Bearer <API_KEY>` validated using constant-time comparison against the stored hashed/configured key in `AppSettings`.
- Raw webhook payloads and parsed outcomes MUST be logged in `WebhookLog` for auditability and "Pending Review" triage.
- Never expose the API key in client-side bundles except when explicitly fetched/rotated by the authenticated Settings view.

---

## 4. Persistent Memory & Workflow Protocol (STRICT)
1. **Before starting any work** in a session or phase, read `AGENT.md`, `SCHEMA.md`, and `PROGRESS.md`.
2. **After completing every milestone or phase**, you MUST update `PROGRESS.md`:
   - Check off completed tasks (`[ ]` → `[x]`).
   - Append a dated entry to the **Session Changelog** summarizing files created/modified, decisions made, and verification results.
3. Keep `SCHEMA.md` and `PRD.md` synchronized whenever an endpoint, table, or UI contract changes.
4. Follow phased execution: verify each phase cleanly before advancing.
