# PRD.md — Product Requirements Document

## 1. Product Vision
**MoniKu** is a personal, self-hostable **Money Tracker & Financial Management PWA** inspired by **Moni.id**. It solves the everyday Indonesian personal finance problem: money is fragmented across bank accounts (BCA, Mandiri, Jago, SeaBank), e-wallets (GoPay, OVO, DANA, ShopeePay, LinkAja), cash, and savings/investments—making it hard to know true net worth, real spending (excluding top-ups), and monthly budget health.

---

## 2. Target User & Personas
- **Primary User:** Indonesian tech-savvy individual managing daily expenses across multiple banks & e-wallets, using a laptop/desktop for weekly/monthly review and an **iPhone 11** (installed as Home Screen PWA) for 3-second daily logging and automated iOS Shortcuts bank/e-wallet notification capture.

---

## 3. Responsive UI/UX Architecture

### A. Desktop / Laptop Layout (`>= 1024px`)
- **Left Fixed Sidebar (`240px`):**
  - App brand + Privacy Mask toggle ("Hide Balances").
  - Navigation: Dashboard, Transactions, Wallets, Budgets, Pending Review (with unread badge), Settings.
  - Quick "+ Catat Transaksi" primary CTA button.
- **Main Content Area (Multi-column Grid):**
  - Top bar: Month/Period selector (`Desember 2026`), global search, Theme toggle (Light/Dark), Sync/Pending Review pill.
  - **Row 1:** 4 KPI Summary Cards (`Total Saldo`, `Pemasukan Bulan Ini`, `Pengeluaran Bulan Ini`, `Net Cashflow`) with `% vs bulan lalu` delta badges.
  - **Row 2 (8/4 split):** Cashflow Trend Chart (Bar/Area Income vs. Expense) + Wallet Distribution Card.
  - **Row 3 (5/7 split):** Expense Breakdown by Category (Donut + legend) + Budget Health Progress List.
  - **Row 4:** Recent Transactions Feed grouped by date + Quick Pending Review queue.

### B. Mobile / iPhone 11 PWA Layout (`< 768px`, `414×896` standalone)
- **Top Sticky Header (`env(safe-area-inset-top)` aware):**
  - Compact Net Worth summary pill + Privacy eye toggle + Month picker + Pending Review bell badge.
- **Single-Column Scrollable Feed (`padding-bottom` clears bottom nav + home indicator):**
  - Horizontal swipeable **Wallet Cards Carousel** (snap scroll).
  - Compact 2×2 KPI Grid.
  - Swipable/tabbed Analytics Card (Cashflow Trend / Category Donut).
  - Budget Alerts (top 3 categories closest to limit).
  - Grouped Transactions Feed ("Hari Ini", "Kemarin").
- **Thumb-Friendly Bottom Navigation Bar (5 slots, `env(safe-area-inset-bottom)` padded):**
  1. `Beranda` (Dashboard)
  2. `Transaksi` (History & Filter)
  3. **`+` Center Prominent FAB** (Opens Quick-Add Numeric Drawer)
  4. `Anggaran` (Budgets & Analytics)
  5. `Dompet` (Wallets & Settings / Pending Review)

---

## 4. Core Features & User Flows

### Feature 1: Multi-Wallet & Account Management
- **Supported Wallet Presets & Types:**
  - `ewallet`: GoPay, OVO, DANA, ShopeePay, LinkAja
  - `bank`: BCA, Mandiri, BNI, BRI, Jago, SeaBank
  - `cash`: Dompet Tunai
  - `investment`: Reksadana / Tabungan
- **Capabilities:**
  - Create, edit, archive/hide wallets with custom brand color, icon/badge, and initial balance.
  - Real-time total net balance across active wallets (`includeInTotal` flag for e.g. locked investments if desired).
  - **Global Privacy Mode:** One-tap toggle masks all balances with `Rp ••••••` (persisted in `localStorage`).
  - **Internal Transfer Flow:** Select `Dari Dompet` → `Ke Dompet`, Amount, optional `Biaya Admin` (if > 0, recorded cleanly as a separate Bank/Admin Fee expense or linked fee), Date, Note. Does NOT inflate monthly income/expense.

### Feature 2: Smart Transaction Tracking & 3-Second Quick Entry
- **Transaction Types:** `expense` (Pengeluaran), `income` (Pemasukan), `transfer` (Pindah Saldo).
- **Fields:**
  - `amount` (IDR integer, required, > 0)
  - `type` (`expense` | `income` | `transfer`)
  - `walletId` (source wallet; or source for transfer)
  - `toWalletId` (destination wallet; required when `type === 'transfer'`)
  - `categoryId` (required for `expense` and `income`)
  - `occurredAt` (date + time, defaults to `now`)
  - `merchant` / `note` (e.g., `"Kopi Kenangan"`, `"GoRide ke Stasiun"`)
  - `tags` (comma-separated or JSON array, e.g., `["kopi", "kerja"]`)
- **iPhone 11 Quick-Add Drawer:**
  - Opens immediately with Type segmented toggle (`Keluar` | `Masuk` | `Transfer`).
  - Large numeric display + quick amount chips (`+10rb`, `+25rb`, `+50rb`, `+100rb`) + native `inputMode="numeric"` / custom thumb keypad.
  - Horizontal quick-pick chips for most-used Wallets & Categories.
  - Single-tap "Simpan" commits in < 300ms with optimistic feedback.
- **History, Search & Export:**
  - Search by merchant/note/tag.
  - Multi-filter: Wallet, Category, Type, Date Range, Review Status.
  - Export filtered transactions as `.csv` (Excel-compatible UTF-8 BOM) or `.json`.

### Feature 3: Automated Transaction Ingestion API (iOS Shortcuts Ready)
- **Endpoint:** `POST /api/webhook/transaction`
- **Authentication:** `Authorization: Bearer <API_KEY>` (generated/rotated in Settings).
- **Accepted Payloads:**
  1. **Raw Notification Text (Primary iOS Shortcuts flow):**
     ```json
     {
       "text": "Pembayaran GoPay Rp 28.500 di KOPI KENANGAN berhasil pada 16/12/2026 09:15",
       "source": "ios-shortcut-gopay"
     }
     ```
  2. **Structured / Semi-Structured JSON:**
     ```json
     {
       "amount": 150000,
       "type": "expense",
       "wallet": "BCA",
       "merchant": "Indomaret",
       "category": "Belanja",
       "note": "Auto BCA m-Banking",
       "occurredAt": "2026-12-16T09:15:00+07:00",
       "source": "ios-shortcut-bca"
     }
     ```
- **Smart Regex & Heuristic Parser (`src/lib/webhook-parser.ts`):**
  - Extracts IDR amounts (`Rp 28.500`, `IDR 150,000`, `Rp28500`, `Nominal: Rp 50.000`).
  - Detects direction (`expense` vs `income` vs `transfer`):
    - Income keywords: `masuk`, `diterima`, `transfer masuk`, `top up berhasil`, `cashback`, `gaji`, `refund`, `kredit`.
    - Expense keywords: `pembayaran`, `bayar`, `transaksi`, `debit`, `keluar`, `pembelian`, `transfer ke`, `tarik tunai`.
  - Auto-routes Wallet by keyword match (`gopay`, `ovo`, `dana`, `shopeepay`, `linkaja`, `bca`, `mandiri`, `bni`, `bri`, `jago`, `seabank`, `tunai`).
  - Extracts Merchant name (e.g., text after `di `, `ke `, `merchant `, or `at `) and suggests a Category based on merchant/keyword rules.
  - Marks created transaction as `isAutoCaptured = true`, `reviewStatus = 'pending'` so the user sees a **"Pending Review"** badge in the UI to verify, edit category/wallet, or approve with one tap.
- **Parser Responses:**
  - `201 Created`: `{ ok: true, transaction, logId, parsed: { confidence, matchedWallet, matchedCategory } }`
  - `401 Unauthorized`: Invalid or missing Bearer token
  - `422 Unprocessable Entity`: Could not parse a valid positive amount (still saved to `WebhookLog` with `status = 'failed'` for debugging in Settings).

### Feature 4: Budgeting & Category Limits
- Monthly budget limit per expense category (e.g., `Makan & Minum`: `Rp 2.000.000`).
- Progress calculation for selected month (`YYYY-MM`):
  - `spent` = sum of `expense` transactions in that category for that month (excluding transfers).
  - `percentage = (spent / limitAmount) * 100`
  - **Color Thresholds:**
    - `< 75%`: Safe (Emerald Green)
    - `75% – 90%`: Warning (Amber)
    - `> 90%`: Over/Critical (Rose Red)
  - **Daily Safe-to-Spend:** `Math.max(0, Math.floor((limitAmount - spent) / remainingDaysInMonth))`

### Feature 5: Financial Analytics & Insights
- **KPI Summary Cards:** Total Net Balance, Monthly Income, Monthly Expense, Net Cashflow (`Income - Expense`), plus percentage change vs. previous month.
- **Charts (`recharts`):**
  - **Cashflow Trend:** Daily/Weekly grouped Bar or Area chart showing Income vs. Expense in the active period.
  - **Category Expense Breakdown:** Donut chart with interactive hover/tap legend & percentages.
  - **Wallet Distribution:** Horizontal bar or stacked breakdown showing balance share across E-Wallets, Banks, and Cash.

### Feature 6: PWA, Offline Support & Settings
- **Installability:** Complete `manifest.json` (`display: "standalone"`, `start_url: "/"`, theme & background colors, maskable + standard icons).
- **Offline Caching:** Service worker caches app shell & static assets; graceful offline indicator if backend/DB is unreachable.
- **Appearance:** Light Mode & Dark Mode toggle (respecting system preference initially, persisted).
- **Settings Page:**
  - Manage / generate / copy personal Webhook `API_KEY`.
  - Built-in **Webhook Tester** (paste sample BCA/GoPay notification text and dry-run or execute `POST /api/webhook/transaction` with live parsed preview).
  - iOS Shortcuts step-by-step setup guide card.
  - Data backup export (JSON/CSV).

---

## 5. REST API Surface Specification

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health & DB status check |
| `GET/POST` | `/api/wallets` | List all wallets + net balance; create new wallet |
| `PATCH/DELETE` | `/api/wallets/[id]` | Update wallet details/archive; delete empty wallet |
| `GET/POST` | `/api/categories` | List categories (with subcategories); create custom category |
| `GET/POST` | `/api/transactions` | Query filtered transactions + summary totals; create expense/income/transfer |
| `PATCH/DELETE` | `/api/transactions/[id]` | Edit, approve (`reviewStatus`), or delete transaction (atomically reverses/reapplies wallet balances) |
| `GET/POST` | `/api/budgets` | Get monthly budget progress; upsert category monthly limit |
| `DELETE` | `/api/budgets/[id]` | Remove budget rule |
| `GET` | `/api/analytics` | Aggregated KPIs, month-over-month deltas, cashflow series, category breakdown, wallet distribution |
| `POST` | `/api/webhook/transaction` | Bearer-authenticated ingestion endpoint for iOS Shortcuts & external automations |
| `GET` | `/api/webhook/logs` | View recent webhook ingestion logs & parser results |
| `GET/PATCH` | `/api/settings` | Read settings (masked API key, theme, currency) or rotate API key |
| `GET` | `/api/export` | Download transactions as CSV or JSON |
