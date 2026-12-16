# MoniKu — Personal Money Tracker & Financial Management PWA

A responsive, self-hostable personal money tracker and financial management Progressive Web App (PWA) inspired by [Moni.id](https://moni.id/dashboard), tailored for Indonesian wallets, banks, and iOS Shortcuts auto-capture.

## Key Features
- **Multi-Wallet Indonesian Context:** GoPay, OVO, DANA, ShopeePay, LinkAja, Bank BCA, Mandiri, BNI, BRI, Jago, SeaBank, Cash, and Investments with atomic **Internal Transfers** (excluded from income/expense reports).
- **3-Second Quick-Add UX:** Numeric-first bottom drawer on mobile (iPhone 11 `viewport-fit=cover` & safe-area compliant) and desktop modal.
- **Automated Webhook Ingestion (`POST /api/webhook/transaction`):** Bearer-authenticated endpoint with a built-in Indonesian notification regex parser for iOS Shortcuts, plus a **Pending Review** queue and live Settings simulator.
- **Budgeting & Analytics:** Monthly category limits (`<75%` Safe, `75–90%` Warning, `>90%` Over), daily safe-to-spend, Cashflow Trend, Category Donut, and Wallet Distribution charts.
- **PWA & Offline Support:** `manifest.json`, Service Worker (`public/sw.js`), Dark/Light theme toggle, Privacy Balance Mask toggle, and CSV/JSON export.

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

3. **Initialize Supabase PostgreSQL database & seed default wallets/categories:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Run the app:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (or `http://<YOUR_LAN_IP>:3000` on your phone).

## Documentation
- `AGENT.md` — Project rules, IDR formatting, and iOS safe-area guidelines
- `PRD.md` — Product requirements and REST API specification
- `SCHEMA.md` — SQLite schema and state architecture
- `PROGRESS.md` — Implementation checklist and changelog
