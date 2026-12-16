# SCHEMA.md — Database & State Architecture

## 1. Database Engine
- **Engine:** SQLite (local single-file database `prisma/dev.db` or `data/moniku.db` for zero-config self-hosting).
- **Monetary Representation:** All money columns are stored as **signed/unsigned 64-bit integers (`INTEGER`)** in Indonesian Rupiah (`IDR`). Example: `Rp 150.000` → `150000`.
- **Timestamps:** Stored as UTC ISO-8601 `DATETIME` strings.

---

## 2. Entity-Relationship Overview

```text
Wallet (1) ────────< Transaction (source: walletId)
Wallet (1) ────────< Transaction (destination: toWalletId, nullable)
Category (1) ──────< Category (parentId self-relation for sub-categories)
Category (1) ──────< Transaction (categoryId, nullable for transfers)
Category (1) ──────< Budget (categoryId + month)
Wallet / Category ─< RecurringBill (upcoming / scheduled bills)
Transaction (0..1) ── WebhookLog (transactionId)
```

---

## 3. Core Tables & Columns

### 3.1 `wallets`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT (cuid/uuid)` | PK | Unique wallet ID |
| `name` | `TEXT` | NOT NULL | Display name (e.g., `"GoPay"`, `"Bank BCA"`, `"Dompet Tunai"`) |
| `slug` | `TEXT` | UNIQUE, NOT NULL | Normalized identifier for webhook matching (`"gopay"`, `"bca"`) |
| `type` | `TEXT` | NOT NULL | `'ewallet'` \| `'bank'` \| `'cash'` \| `'investment'` |
| `provider` | `TEXT` | NOT NULL | Preset brand key (`"gopay"`, `"ovo"`, `"dana"`, `"shopeepay"`, `"linkaja"`, `"bca"`, `"mandiri"`, `"bni"`, `"bri"`, `"jago"`, `"seabank"`, `"cash"`, `"investment"`) |
| `balance` | `INTEGER` | NOT NULL, DEFAULT 0 | Current balance in IDR |
| `color` | `TEXT` | NOT NULL | Hex brand accent color (e.g., `#00AED6`, `#0060AF`) |
| `icon` | `TEXT` | NOT NULL | Icon identifier or short badge |
| `includeInTotal` | `BOOLEAN` | NOT NULL, DEFAULT true | Whether wallet counts toward Total Net Balance |
| `isArchived` | `BOOLEAN` | NOT NULL, DEFAULT false | Soft-archive without losing historical transactions |
| `sortOrder` | `INTEGER` | NOT NULL, DEFAULT 0 | Display ordering |
| `createdAt` | `DATETIME` | NOT NULL | Creation timestamp |
| `updatedAt` | `DATETIME` | NOT NULL | Last update timestamp |

### 3.2 `categories`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Unique category ID |
| `name` | `TEXT` | NOT NULL | e.g., `"Makan & Minum"`, `"Transportasi"`, `"Gaji"` |
| `slug` | `TEXT` | UNIQUE, NOT NULL | Normalized slug (`"makan-minum"`, `"transportasi"`) |
| `type` | `TEXT` | NOT NULL | `'expense'` \| `'income'` |
| `icon` | `TEXT` | NOT NULL | Lucide icon name (e.g., `"utensils"`, `"car"`) |
| `color` | `TEXT` | NOT NULL | Hex color for charts & pills |
| `parentId` | `TEXT` | FK → `categories.id`, NULLABLE | Supports optional sub-categories (e.g., `"Kopi & Snack"` under `"Makan & Minum"`) |
| `keywords` | `TEXT` | NOT NULL, DEFAULT `'[]'` | JSON array of merchant/text keywords for auto-categorization |
| `isSystem` | `BOOLEAN` | NOT NULL, DEFAULT false | Seeded default category flag |
| `createdAt` | `DATETIME` | NOT NULL | Creation timestamp |

### 3.3 `transactions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Unique transaction ID |
| `type` | `TEXT` | NOT NULL | `'expense'` \| `'income'` \| `'transfer'` |
| `amount` | `INTEGER` | NOT NULL | Positive IDR amount (`> 0`) |
| `adminFee` | `INTEGER` | NOT NULL, DEFAULT 0 | Optional transfer admin fee (deducted from source wallet if transfer has fee) |
| `walletId` | `TEXT` | FK → `wallets.id`, NOT NULL | Source wallet (expense/transfer) or receiving wallet (income) |
| `toWalletId` | `TEXT` | FK → `wallets.id`, NULLABLE | Destination wallet (`transfer` only) |
| `categoryId` | `TEXT` | FK → `categories.id`, NULLABLE | Category (`expense` / `income`; null for `transfer`) |
| `merchant` | `TEXT` | NULLABLE | Merchant or counterparty name (e.g., `"Kopi Kenangan"`) |
| `note` | `TEXT` | NULLABLE | Free-text user note |
| `tags` | `TEXT` | NOT NULL, DEFAULT `'[]'` | JSON array of string tags |
| `occurredAt` | `DATETIME` | NOT NULL | Transaction date & time (indexed) |
| `isAutoCaptured` | `BOOLEAN` | NOT NULL, DEFAULT false | `true` when created via `/api/webhook/transaction` |
| `reviewStatus` | `TEXT` | NOT NULL, DEFAULT `'approved'` | `'approved'` \| `'pending'` \| `'rejected'` |
| `source` | `TEXT` | NOT NULL, DEFAULT `'manual'` | `'manual'` \| `'webhook'` \| `'recurring'` |
| `createdAt` | `DATETIME` | NOT NULL | Record creation timestamp |
| `updatedAt` | `DATETIME` | NOT NULL | Last edit timestamp |

**Indexes on `transactions`:**
- `idx_transactions_occurredAt` (`occurredAt DESC`)
- `idx_transactions_walletId` (`walletId`)
- `idx_transactions_type_occurredAt` (`type`, `occurredAt`)
- `idx_transactions_reviewStatus` (`reviewStatus`)

### 3.4 `budgets`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Unique budget ID |
| `categoryId` | `TEXT` | FK → `categories.id`, NOT NULL | Target expense category |
| `month` | `TEXT` | NOT NULL | Format `'YYYY-MM'` (e.g., `'2026-12'`) |
| `limitAmount` | `INTEGER` | NOT NULL | Monthly spending cap in IDR |
| `alertThreshold` | `INTEGER` | NOT NULL, DEFAULT 75 | Warning percentage threshold |
| `createdAt` | `DATETIME` | NOT NULL | Creation timestamp |
| `updatedAt` | `DATETIME` | NOT NULL | Update timestamp |

**Unique Constraint:** `(categoryId, month)`

### 3.5 `recurring_bills`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Unique recurring bill ID |
| `title` | `TEXT` | NOT NULL | e.g., `"WiFi Biznet"`, `"Kos Bulanan"`, `"Spotify"` |
| `type` | `TEXT` | NOT NULL | `'expense'` \| `'income'` |
| `amount` | `INTEGER` | NOT NULL | Expected IDR amount |
| `walletId` | `TEXT` | FK → `wallets.id`, NOT NULL | Default wallet |
| `categoryId` | `TEXT` | FK → `categories.id`, NOT NULL | Default category |
| `frequency` | `TEXT` | NOT NULL | `'weekly'` \| `'monthly'` \| `'yearly'` |
| `dayOfMonth` | `INTEGER` | NULLABLE | Billing day (`1–31`) for monthly bills |
| `nextDueDate` | `DATETIME` | NOT NULL | Next scheduled due date |
| `isActive` | `BOOLEAN` | NOT NULL, DEFAULT true | Active toggle |
| `createdAt` | `DATETIME` | NOT NULL | Creation timestamp |
| `updatedAt` | `DATETIME` | NOT NULL | Update timestamp |

### 3.6 `webhook_logs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Unique log ID |
| `source` | `TEXT` | NOT NULL | Caller label (e.g., `"ios-shortcut-gopay"`) |
| `rawPayload` | `TEXT` | NOT NULL | Raw JSON body received |
| `extractedText` | `TEXT` | NULLABLE | Notification text inspected by parser |
| `parsedData` | `TEXT` | NULLABLE | JSON snapshot of parser output (amount, type, wallet, merchant, confidence) |
| `status` | `TEXT` | NOT NULL | `'success'` \| `'failed'` \| `'ignored'` |
| `errorMessage` | `TEXT` | NULLABLE | Reason if parsing failed (`422`) |
| `transactionId` | `TEXT` | FK → `transactions.id`, NULLABLE | Linked transaction created on success |
| `createdAt` | `DATETIME` | NOT NULL | Ingestion timestamp |

### 3.7 `app_settings`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | PK | Singleton key (`'default'`) |
| `webhookApiKey` | `TEXT` | NOT NULL | Personal Bearer API key for `/api/webhook/transaction` |
| `defaultCurrency` | `TEXT` | NOT NULL, DEFAULT `'IDR'` | Display currency |
| `timezone` | `TEXT` | NOT NULL, DEFAULT `'Asia/Jakarta'` | Display & grouping timezone |
| `updatedAt` | `DATETIME` | NOT NULL | Last settings update |

---

## 4. Client State Architecture
- **Server State / Data Fetching:** Next.js App Router + typed REST API calls (`fetch` with SWR-style revalidation / custom `useFinanceData` hook or React Context provider refreshing Dashboard/Transactions/Wallets after mutations).
- **UI & Preference State (`localStorage`):**
  - `moniku_privacy_mode`: `boolean` (mask/unmask balances globally)
  - `moniku_theme`: `'light' | 'dark' | 'system'`
  - `moniku_active_month`: `'YYYY-MM'`
- **Offline Behavior (Phase 4):**
  - Service Worker caches static shell & assets.
  - Last fetched dashboard snapshot cached cleanly so offline opens show last known balances with an `"Offline Mode"` banner.
