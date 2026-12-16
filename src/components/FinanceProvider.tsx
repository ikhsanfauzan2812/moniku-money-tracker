'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getCurrentJakartaMonth } from '@/lib/format';
import type {
  AnalyticsResponse,
  BudgetDTO,
  CategoryDTO,
  TransactionDTO,
  TransactionType,
  WalletDTO,
} from '@/types/finance';

export interface QuickAddPreset {
  type?: TransactionType;
  walletId?: string;
  toWalletId?: string;
  editingTx?: TransactionDTO | null;
}

interface FinanceContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  activeMonth: string;
  setActiveMonth: (month: string) => void;
  stepMonth: (delta: -1 | 1) => void;
  wallets: WalletDTO[];
  totalBalance: number;
  categories: CategoryDTO[];
  analytics: AnalyticsResponse | null;
  budgets: BudgetDTO[];
  budgetSummary: { totalLimit: number; totalSpent: number; remainingDays: number };
  recentTransactions: TransactionDTO[];
  pendingTransactions: TransactionDTO[];
  loading: boolean;
  refreshAll: () => Promise<void>;
  isQuickAddOpen: boolean;
  quickAddPreset: QuickAddPreset | null;
  openQuickAdd: (preset?: QuickAddPreset) => void;
  closeQuickAdd: () => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [privacyMode, setPrivacyMode] = useState<boolean>(false);
  const [activeMonth, setActiveMonthState] = useState<string>(() => getCurrentJakartaMonth());

  const [wallets, setWallets] = useState<WalletDTO[]>([]);
  const [totalBalance, setTotalBalance] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [budgets, setBudgets] = useState<BudgetDTO[]>([]);
  const [budgetSummary, setBudgetSummary] = useState({
    totalLimit: 0,
    totalSpent: 0,
    remainingDays: 15,
  });
  const [recentTransactions, setRecentTransactions] = useState<TransactionDTO[]>([]);
  const [pendingTransactions, setPendingTransactions] = useState<TransactionDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddPreset, setQuickAddPreset] = useState<QuickAddPreset | null>(null);

  useEffect(() => {
    try {
      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');
      const savedPrivacy = localStorage.getItem('moniku_privacy_mode');
      if (savedPrivacy === 'true') setPrivacyMode(true);
      const savedMonth = localStorage.getItem('moniku_active_month');
      if (savedMonth && /^\d{4}-\d{2}$/.test(savedMonth)) {
        setActiveMonthState(savedMonth);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('moniku_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('moniku_privacy_mode', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setActiveMonth = useCallback((month: string) => {
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    setActiveMonthState(month);
    try {
      localStorage.setItem('moniku_active_month', month);
    } catch {
      // ignore
    }
  }, []);

  const stepMonth = useCallback(
    (delta: -1 | 1) => {
      const [y, m] = activeMonth.split('-').map((n) => Number.parseInt(n, 10));
      const d = new Date(Date.UTC(y, m - 1 + delta, 15));
      const next = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      setActiveMonth(next);
    },
    [activeMonth, setActiveMonth]
  );

  const refreshAll = useCallback(async () => {
    try {
      const [wRes, cRes, aRes, bRes, txRes, pendingRes] = await Promise.all([
        fetch('/api/wallets', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
        fetch(`/api/analytics?month=${activeMonth}`, { cache: 'no-store' }),
        fetch(`/api/budgets?month=${activeMonth}`, { cache: 'no-store' }),
        fetch(`/api/transactions?month=${activeMonth}&limit=50`, { cache: 'no-store' }),
        fetch('/api/transactions?reviewStatus=pending&limit=25', { cache: 'no-store' }),
      ]);

      if (wRes.ok) {
        const wJson = (await wRes.json()) as { wallets: WalletDTO[]; totalBalance: number };
        setWallets(wJson.wallets);
        setTotalBalance(wJson.totalBalance);
      }
      if (cRes.ok) {
        const cJson = (await cRes.json()) as { categories: CategoryDTO[] };
        setCategories(cJson.categories);
      }
      if (aRes.ok) {
        const aJson = (await aRes.json()) as AnalyticsResponse;
        setAnalytics(aJson);
      }
      if (bRes.ok) {
        const bJson = (await bRes.json()) as {
          budgets: BudgetDTO[];
          totalLimit: number;
          totalSpent: number;
          remainingDays: number;
        };
        setBudgets(bJson.budgets);
        setBudgetSummary({
          totalLimit: bJson.totalLimit,
          totalSpent: bJson.totalSpent,
          remainingDays: bJson.remainingDays,
        });
      }
      if (txRes.ok) {
        const txJson = (await txRes.json()) as { transactions: TransactionDTO[] };
        setRecentTransactions(txJson.transactions);
      }
      if (pendingRes.ok) {
        const pJson = (await pendingRes.json()) as { transactions: TransactionDTO[] };
        setPendingTransactions(pJson.transactions);
      }
    } finally {
      setLoading(false);
    }
  }, [activeMonth]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const openQuickAdd = useCallback((preset?: QuickAddPreset) => {
    setQuickAddPreset(preset ?? null);
    setIsQuickAddOpen(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setIsQuickAddOpen(false);
    setQuickAddPreset(null);
  }, []);

  return (
    <FinanceContext.Provider
      value={{
        theme,
        toggleTheme,
        privacyMode,
        togglePrivacyMode,
        activeMonth,
        setActiveMonth,
        stepMonth,
        wallets,
        totalBalance,
        categories,
        analytics,
        budgets,
        budgetSummary,
        recentTransactions,
        pendingTransactions,
        loading,
        refreshAll,
        isQuickAddOpen,
        quickAddPreset,
        openQuickAdd,
        closeQuickAdd,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
