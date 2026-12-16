'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import {
  CategoryBreakdownCard,
  CashflowTrendCard,
  WalletDistributionCard,
} from '@/components/DashboardCharts';
import { useFinance } from '@/components/FinanceProvider';
import { DynamicIcon, getWalletShortBadge, getWalletTypeLabel } from '@/components/IconMapper';
import { TransactionRow } from '@/components/TransactionRow';
import {
  formatCompactIDR,
  formatDateGroupLabel,
  formatIDR,
  getJakartaDateKey,
} from '@/lib/format';
import type { TransactionDTO } from '@/types/finance';

function DeltaBadge({
  delta,
  invertGood = false,
}: {
  delta: number | null | undefined;
  invertGood?: boolean;
}) {
  if (delta === null || delta === undefined) {
    return (
      <span className="text-[11px] font-medium text-slate-400">vs bln lalu: —</span>
    );
  }
  const positive = delta >= 0;
  const isGood = invertGood ? !positive : positive;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        isGood
          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
      }`}
    >
      {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {positive ? '+' : ''}
      {delta}%
    </span>
  );
}

export default function DashboardPage() {
  const {
    wallets,
    totalBalance,
    analytics,
    budgets,
    budgetSummary,
    recentTransactions,
    pendingTransactions,
    privacyMode,
    loading,
    openQuickAdd,
  } = useFinance();

  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, TransactionDTO[]>();
    for (const tx of recentTransactions.slice(0, 10)) {
      const key = getJakartaDateKey(tx.occurredAt);
      const list = groups.get(key) ?? [];
      list.push(tx);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [recentTransactions]);

  const summary = analytics?.summary;

  return (
    <div className="space-y-6">
      {/* Pending Review Banner */}
      {pendingTransactions.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-3xl border border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {pendingTransactions.length} Transaksi Auto-Captured Menunggu Review
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Terdeteksi dari webhook / iOS Shortcuts. Verifikasi kategori atau setujui langsung.
              </p>
            </div>
          </div>
          <Link
            href="/transactions?reviewStatus=pending"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600"
          >
            Tinjau Sekarang <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Row 1: 4 Moni-style KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {/* Total Balance */}
        <div className="col-span-2 rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 via-white to-white p-5 shadow-2xs sm:col-span-1 dark:from-emerald-500/15 dark:via-slate-900 dark:to-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Saldo Bersih
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <WalletIcon className="h-4 w-4" />
            </span>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            {loading ? '...' : formatIDR(totalBalance, { masked: privacyMode })}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{wallets.length} dompet aktif</span>
            <button
              type="button"
              onClick={() => openQuickAdd({ type: 'transfer' })}
              className="inline-flex items-center gap-1 font-bold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <ArrowLeftRight className="h-3 w-3" /> Pindah Saldo
            </button>
          </div>
        </div>

        {/* Monthly Income */}
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pemasukan
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <div className="tabular-nums mt-2 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
            {loading
              ? '...'
              : formatIDR(summary?.monthlyIncome ?? 0, { masked: privacyMode })}
          </div>
          <div className="mt-2">
            <DeltaBadge delta={summary?.incomeDeltaPct} />
          </div>
        </div>

        {/* Monthly Expense */}
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pengeluaran
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="tabular-nums mt-2 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
            {loading
              ? '...'
              : formatIDR(summary?.monthlyExpense ?? 0, { masked: privacyMode })}
          </div>
          <div className="mt-2">
            <DeltaBadge delta={summary?.expenseDeltaPct} invertGood />
          </div>
        </div>

        {/* Net Cashflow */}
        <div className="col-span-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:col-span-1 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Net Cashflow
            </span>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Bulan Ini
            </span>
          </div>
          <div
            className={`tabular-nums mt-2 text-lg font-extrabold sm:text-xl ${
              (summary?.netCashflow ?? 0) >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {loading
              ? '...'
              : formatIDR(summary?.netCashflow ?? 0, {
                  signed: true,
                  masked: privacyMode,
                })}
          </div>
          <div className="mt-2">
            <DeltaBadge delta={summary?.netDeltaPct} />
          </div>
        </div>
      </section>

      {/* Wallets Horizontal Strip (Mobile-friendly Snap Scroll + Desktop Wrap) */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Dompet & Rekening
          </h2>
          <Link
            href="/wallets"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Kelola Semua <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 xl:grid-cols-4">
          {wallets.slice(0, 8).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => openQuickAdd({ type: 'expense', walletId: w.id })}
              className="group relative flex min-w-[205px] snap-start flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-500/50 active:scale-[0.98] sm:min-w-0 dark:border-slate-800 dark:bg-slate-900"
            >
              <div
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: w.color }}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: w.color }}
                  >
                    {getWalletShortBadge(w.provider, w.name)}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {w.name}
                    </div>
                    <div className="text-[10px] font-medium text-slate-400">
                      {getWalletTypeLabel(w.type)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="tabular-nums mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                {formatIDR(w.balance, { masked: privacyMode })}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Row 2: Cashflow Trend (8 cols) + Wallet Distribution (4 cols) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CashflowTrendCard trend={analytics?.cashflowTrend ?? []} />
        </div>
        <div className="lg:col-span-4">
          <WalletDistributionCard
            distribution={analytics?.walletDistribution ?? []}
            totalBalance={totalBalance}
          />
        </div>
      </section>

      {/* Row 3: Category Breakdown Donut (5 cols) + Budget Health (7 cols) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CategoryBreakdownCard
            breakdown={analytics?.categoryBreakdown ?? []}
            totalExpense={summary?.monthlyExpense ?? 0}
          />
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Kesehatan Anggaran
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terpakai {formatCompactIDR(budgetSummary.totalSpent, privacyMode)} dari{' '}
                {formatCompactIDR(budgetSummary.totalLimit, privacyMode)} • Sisa{' '}
                {budgetSummary.remainingDays} hari
              </p>
            </div>
            <Link
              href="/budgets"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Atur Budget <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {budgets.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-4 text-center dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada budget kategori untuk bulan ini.
              </p>
              <Link
                href="/budgets"
                className="mt-2 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white"
              >
                Buat Anggaran
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {budgets.slice(0, 5).map((b) => {
                const barColor =
                  b.status === 'over'
                    ? 'bg-rose-500'
                    : b.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                const badgeClass =
                  b.status === 'over'
                    ? 'text-rose-600 bg-rose-500/15 dark:text-rose-400'
                    : b.status === 'warning'
                      ? 'text-amber-600 bg-amber-500/15 dark:text-amber-300'
                      : 'text-emerald-600 bg-emerald-500/15 dark:text-emerald-400';

                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: b.category.color }}
                        >
                          <DynamicIcon name={b.category.icon} className="h-3.5 w-3.5" />
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {b.category.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCompactIDR(b.spent, privacyMode)} /{' '}
                          {formatCompactIDR(b.limitAmount, privacyMode)}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
                          {b.percentage}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>
                        {b.remaining >= 0
                          ? `Sisa ${formatIDR(b.remaining, { masked: privacyMode })}`
                          : `Over ${formatIDR(Math.abs(b.remaining), { masked: privacyMode })}`}
                      </span>
                      <span>
                        Aman/hari: {formatIDR(b.dailySafeToSpend, { masked: privacyMode })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 4: Recent Transactions Feed Grouped by Date */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Transaksi Terbaru
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dikelompokkan berdasarkan tanggal (WIB)
            </p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Lihat Semua <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {groupedTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Belum ada transaksi di bulan ini. Ketuk tombol <strong>+</strong> untuk mencatat.
          </div>
        ) : (
          <div className="space-y-5">
            {groupedTransactions.map(([dateKey, items]) => (
              <div key={dateKey} className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {formatDateGroupLabel(dateKey)}
                </div>
                <div className="space-y-2">
                  {items.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
