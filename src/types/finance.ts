export type WalletType = 'ewallet' | 'bank' | 'cash' | 'investment';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type ReviewStatus = 'approved' | 'pending' | 'rejected';

export type TransactionSource = 'manual' | 'webhook' | 'recurring';

export interface WalletDTO {
  id: string;
  name: string;
  slug: string;
  type: WalletType;
  provider: string;
  balance: number;
  color: string;
  icon: string;
  includeInTotal: boolean;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
  parentId: string | null;
  keywords: string[];
  isSystem: boolean;
}

export interface TransactionDTO {
  id: string;
  type: TransactionType;
  amount: number;
  adminFee: number;
  walletId: string;
  toWalletId: string | null;
  categoryId: string | null;
  merchant: string | null;
  note: string | null;
  tags: string[];
  occurredAt: string;
  isAutoCaptured: boolean;
  reviewStatus: ReviewStatus;
  source: TransactionSource;
  createdAt: string;
  updatedAt: string;
  wallet?: Pick<WalletDTO, 'id' | 'name' | 'slug' | 'type' | 'provider' | 'color' | 'icon'>;
  toWallet?: Pick<WalletDTO, 'id' | 'name' | 'slug' | 'type' | 'provider' | 'color' | 'icon'> | null;
  category?: Pick<CategoryDTO, 'id' | 'name' | 'slug' | 'type' | 'icon' | 'color'> | null;
}

export interface BudgetDTO {
  id: string;
  categoryId: string;
  month: string;
  limitAmount: number;
  alertThreshold: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'safe' | 'warning' | 'over';
  dailySafeToSpend: number;
  category: Pick<CategoryDTO, 'id' | 'name' | 'slug' | 'icon' | 'color'>;
}

export interface AnalyticsResponse {
  month: string;
  summary: {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpense: number;
    netCashflow: number;
    incomeDeltaPct: number | null;
    expenseDeltaPct: number | null;
    netDeltaPct: number | null;
    pendingReviewCount: number;
  };
  cashflowTrend: Array<{
    date: string;
    label: string;
    income: number;
    expense: number;
  }>;
  categoryBreakdown: Array<{
    categoryId: string;
    name: string;
    color: string;
    icon: string;
    amount: number;
    percentage: number;
  }>;
  walletDistribution: Array<{
    type: WalletType;
    label: string;
    amount: number;
    percentage: number;
  }>;
}
