# PROGRESS.md — Task Checklist & Changelog

## Execution Checklist

### Phase 1: Memory System, Folder Structure & PWA Manifest
- [x] Create `AGENT.md` (Project rules, IDR formatting, iOS safe-area guidelines, memory protocol)
- [x] Create `PRD.md` (Product requirements, Desktop vs. iPhone 11 UX, API contracts)
- [x] Create `SCHEMA.md` (Database schema, relationships, state architecture)
- [x] Create `PROGRESS.md` (Task checklist & session changelog)
- [x] Initialize project folder structure (`src/app`, `src/components`, `src/lib`, `src/types`, `public/icons`, `prisma`)
- [x] Create `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, and `public/manifest.json` + PWA icons

### Phase 2: Database, Seeding & Core APIs + Webhook Parser
- [x] Install dependencies (`next`, `react`, `lucide-react`, `recharts`, `tailwindcss`, ORM/SQLite)
- [x] Configure SQLite database schema matching `SCHEMA.md` & push migrations
- [x] Build IDR currency/date formatting utilities (`src/lib/format.ts`)
- [x] Seed default Indonesian wallets (GoPay, OVO, DANA, ShopeePay, BCA, Mandiri, Jago, SeaBank, Dompet Tunai, Reksadana) & categories
- [x] Build CRUD API routes (`/api/wallets`, `/api/categories`, `/api/transactions`, `/api/budgets`, `/api/analytics`, `/api/settings`, `/api/export`)
- [x] Build Smart Regex/Text Parser & `POST /api/webhook/transaction` + `/api/webhook/logs`
- [x] Verify API routes & atomic balance updates (including internal transfers)

### Phase 3: Responsive Dashboard UI, Wallets, Charts & Budgeting
- [x] Configure global styles (`globals.css`), Light/Dark theme provider, and iPhone 11 `viewport-fit=cover` + safe-area CSS
- [x] Build responsive shell: Desktop Sidebar + Mobile iPhone 11 Bottom Navigation with prominent center `+` Quick-Add button
- [x] Build Quick-Add Numeric-First Drawer (Expense / Income / Transfer)
- [x] Build Dashboard KPI cards (with MoM % deltas), Privacy Balance Mask toggle, and Wallet Carousel/Cards
- [x] Build Interactive Recharts Analytics (Cashflow Trend, Category Expense Donut, Wallet Distribution)
- [x] Build Transactions Feed (grouped `"Hari Ini"`, `"Kemarin"`, search, multi-filter, CSV/JSON export)
- [x] Build Pending Review queue for auto-captured webhook transactions
- [x] Build Budgeting & Category Limits page (Green <75%, Amber 75–90%, Red >90%, daily safe-to-spend)
- [x] Verify Desktop (`1440px`) and iPhone 11 (`414×896`) layouts

### Phase 4: PWA Service Worker, Offline Support & Settings
- [x] Implement Service Worker (`public/sw.js`) & registration + offline indicator
- [x] Build Settings page (API Key generator/rotator, iOS Shortcuts setup guide, live Webhook Tester)
- [x] Run production build & end-to-end verification tests
- [x] Final `PROGRESS.md` update

---

## Session Changelog

### 2026-12-16 — Connected Live Supabase PostgreSQL Database
- Switched [prisma/schema.prisma](file:///c:/Users/USER/Documents/money-manager-pwa/prisma/schema.prisma) datasource provider from `sqlite` to `postgresql`.
- Updated [transactions/route.ts](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/api/transactions/route.ts) search filters to use `mode: 'insensitive'` for PostgreSQL and updated [health/route.ts](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/api/health/route.ts).
- Configured local `.env` (gitignored) with Supabase project `bmkaufvapxqwlwzkzpdx` via IPv4 Session Pooler (`aws-1-eu-west-1.pooler.supabase.com:5432`) and updated `.env.example` + `README.md`.
- Pushed Prisma schema (`db push`) and seeded 11 wallets, 11 categories, sample transactions, budgets, and AppSettings into Supabase PostgreSQL (`prisma/seed.mjs`).

### 2026-12-16 — Phase 4 PWA Service Worker, Offline Support & Settings
- Added PWA Service Worker ([public/sw.js](file:///c:/Users/USER/Documents/money-manager-pwa/public/sw.js)) with app-shell precaching, cache-first static assets, network-first read-only finance GET API fallback (excluding `/api/settings`, `/api/webhook/*`, and `/api/export` for security).
- Added [PwaManager.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/PwaManager.tsx) inside [AppShell.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/AppShell.tsx) to register the Service Worker and display an offline banner when disconnected.
- Completed [settings/page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/settings/page.tsx) with Theme/Privacy toggles, CSV/JSON export, masked Webhook Bearer API Key viewer + clipboard copy + key rotation, iPhone 11 iOS Shortcuts setup guide, interactive Webhook Simulator, and Webhook Ingestion Logs viewer.
- Verified with `npx.cmd tsc --noEmit`, `npm.cmd run build` (18/18 routes built), and live `next start` E2E tests (`/sw.js`, `/manifest.json`, `/settings`, key rotation `401` on old key / `201` on new key, webhook logs, and CSV export).

### 2026-12-16 — Phase 3 Responsive Dashboard UI, Quick-Add, Charts & Budgeting
- Configured Tailwind v4 Dark/Light theming, `100dvh` layout, `viewport-fit=cover`, Apple Web App meta tags, and `env(safe-area-inset-top/bottom)` CSS utilities in [globals.css](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/globals.css) and [layout.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/layout.tsx).
- Built shared state & theme/privacy provider ([FinanceProvider.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/FinanceProvider.tsx)) and responsive shell ([AppShell.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/AppShell.tsx)) with a Desktop fixed sidebar (`lg:`) and an iPhone 11 thumb-friendly bottom navigation bar with a prominent center `+` Quick-Add FAB.
- Built 3-second numeric-first [QuickAddDrawer.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/QuickAddDrawer.tsx) supporting `Keluar`, `Masuk`, and `Transfer` (with optional admin fee), quick IDR chips, and edit mode.
- Built Moni-inspired Dashboard ([page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/page.tsx)), interactive Recharts visualizations ([DashboardCharts.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/DashboardCharts.tsx)), and reusable [TransactionRow.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/components/TransactionRow.tsx) with Pending Review inline Approve/Reject actions.
- Built [transactions/page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/transactions/page.tsx), [budgets/page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/budgets/page.tsx), [wallets/page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/wallets/page.tsx), and Phase 3 [settings/page.tsx](file:///c:/Users/USER/Documents/money-manager-pwa/src/app/settings/page.tsx).
- Verified with `npx.cmd tsc --noEmit`, `npm.cmd run build` (18/18 routes built), and `next start` HTTP 200 smoke checks across all pages and `/manifest.json`.
- Pending user confirmation to begin Phase 4.

### 2026-12-16 — Phase 2 Database, Seeding & Core APIs
- Installed Next.js 15, React 19, Tailwind CSS v4, Lucide React, Recharts, and Prisma 6 (`@prisma/client` + `prisma` SQLite).
- Authored [prisma/schema.prisma](file:///c:/Users/USER/Documents/money-manager-pwa/prisma/schema.prisma) matching `SCHEMA.md`, pushed schema to SQLite (`prisma/dev.db`), and seeded 11 Indonesian wallets, 11 expense/income categories with merchant keywords, sample transactions, budgets, and default `AppSettings` via `prisma/seed.mjs`.
- Built IDR formatting & `Asia/Jakarta` date utilities (`src/lib/format.ts`), atomic balance-updating transaction service (`src/lib/finance-service.ts`), and smart Regex/heuristic notification parser (`src/lib/webhook-parser.ts`).
- Implemented all REST API routes (`/api/health`, `/api/wallets`, `/api/categories`, `/api/transactions`, `/api/budgets`, `/api/analytics`, `/api/webhook/transaction`, `/api/webhook/logs`, `/api/settings`, `/api/export`).
- Verified with `npx.cmd tsc --noEmit` (exit 0) and live HTTP endpoint tests against `next dev`: confirmed 11 seeded wallets, internal transfers updating both balances without inflating monthly expenses, Bearer auth (`401`), unparseable payload handling (`422`), and GoPay notification parsing (`201`).
- Pending user confirmation to begin Phase 3.

### 2026-12-16 — Phase 1 Initialization
- Initialized persistent memory files: `AGENT.md`, `PRD.md`, `SCHEMA.md`, `PROGRESS.md`.
- Established project directory layout (`src/app`, `src/components`, `src/lib`, `src/types`, `prisma`, `public/icons`).
- Added initial `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `.gitignore`, and iPhone 11 PWA `public/manifest.json` with SVG/PNG-ready icon assets.
- Pending user confirmation to begin Phase 2.
