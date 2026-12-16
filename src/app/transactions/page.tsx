'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BellRing, Download, Filter, Plus, Search, X } from 'lucide-react';
import { useFinance } from '@/components/FinanceProvider';
import { TransactionRow } from '@/components/TransactionRow';
import { formatDateGroupLabel, formatIDR, getJakartaDateKey } from '@/lib/format';
import type { TransactionDTO } from '@/types/finance';

function TransactionsContent() {
  const searchParams = useSearchParams();
  const {
    activeMonth,
    wallets,
    categories,
    privacyMode,
    pendingTransactions,
    openQuickAdd,
    recentTransactions,
  } = useFinance();

  const initialReview = searchParams.get('reviewStatus') === 'pending' ? 'pending' : 'all';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [walletFilter, setWalletFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending'>(initialReview);
  const [scopeMonth, setScopeMonth] = useState<'month' | 'all'>('month');
  const [showFilters, setShowFilters] = useState(false);

  const [items, setItems] = useState<TransactionDTO[]>([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, net: 0, count: 0 });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (searchParams.get('reviewStatus') === 'pending') {
      setReviewFilter('pending');
      setScopeMonth('all');
    }
  }, [searchParams]);

  const fetchFiltered = useCallback(async () => {
    setFetching(true);
    try {
      const qs = new URLSearchParams();
      if (scopeMonth === 'month' && reviewFilter !== 'pending') {
        qs.set('month', activeMonth);
      }
      if (search.trim()) qs.set('search', search.trim());
      if (typeFilter !== 'all') qs.set('type', typeFilter);
      if (walletFilter) qs.set('walletId', walletFilter);
      if (categoryFilter) qs.set('categoryId', categoryFilter);
      if (reviewFilter === 'pending') qs.set('reviewStatus', 'pending');
      qs.set('limit', '200');

      const res = await fetch(`/api/transactions?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as {
          transactions: TransactionDTO[];
          totals: { income: number; expense: number; net: number; count: number };
        };
        setItems(json.transactions);
        setTotals(json.totals);
      }
    } finally {
      setFetching(false);
    }
  }, [activeMonth, scopeMonth, search, typeFilter, walletFilter, categoryFilter, reviewFilter]);

  useEffect(() => {
    void fetchFiltered();
  }, [fetchFiltered, recentTransactions]);

  const grouped = useMemo(() => {
    const map = new Map<string, TransactionDTO[]>();
    for (const tx of items) {
      const key = getJakartaDateKey(tx.occurredAt);
      const list = map.get(key) ?? [];
      list.push(tx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [items]);

  const exportUrl = (fmt: 'csv' | 'json') => {
    const qs = new URLSearchParams({ format: fmt });
    if (scopeMonth === 'month') qs.set('month', activeMonth);
    if (typeFilter !== 'all') qs.set('type', typeFilter);
    if (walletFilter) qs.set('walletId', walletFilter);
    return `/api/export?${qs.toString()}`;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
            Riwayat Transaksi
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cari, filter multi-dompet, tinjau auto-capture, dan ekspor CSV/JSON
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportUrl('csv')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </a>
          <a
            href={exportUrl('json')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </a>
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" /> Catat Baru
          </button>
        </div>
      </div>

      {/* Review Mode Tabs & Search */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition ${
                reviewFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Semua Transaksi
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewFilter('pending');
                setScopeMonth('all');
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                reviewFilter === 'pending'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <BellRing className="h-3.5 w-3.5" />
              Pending Review
              {pendingTransactions.length > 0 && (
                <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">
                  {pendingTransactions.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={scopeMonth}
              onChange={(e) => setScopeMonth(e.target.value as 'month' | 'all')}
              className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="month">Bulan Aktif ({activeMonth})</option>
              <option value="all">Semua Tanggal</option>
            </select>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFilters
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Filter className="h-3.5 w-3.5" /> Filter
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari merchant, catatan, atau tag..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Expanded Filter Selectors */}
        {showFilters && (
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | 'expense' | 'income' | 'transfer')
              }
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Semua Tipe</option>
              <option value="expense">Pengeluaran (Keluar)</option>
              <option value="income">Pemasukan (Masuk)</option>
              <option value="transfer">Transfer Internal</option>
            </select>

            <select
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type === 'income' ? 'Masuk' : 'Keluar'})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Filtered Totals Bar */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
          <div>
            <div className="text-[11px] text-slate-400">Masuk ({totals.count} tx)</div>
            <div className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
              {formatIDR(totals.income, { masked: privacyMode })}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Keluar</div>
            <div className="tabular-nums font-bold text-rose-600 dark:text-rose-400">
              {formatIDR(totals.expense, { masked: privacyMode })}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Selisih</div>
            <div className="tabular-nums font-bold text-slate-900 dark:text-white">
              {formatIDR(totals.net, { signed: true, masked: privacyMode })}
            </div>
          </div>
        </div>
      </div>

      {/* Grouped Feed */}
      <div className="space-y-5">
        {fetching && items.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
            Memuat transaksi...
          </div>
        ) : grouped.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {reviewFilter === 'pending'
              ? 'Tidak ada transaksi yang menunggu review.'
              : 'Tidak ada transaksi yang cocok dengan filter.'}
          </div>
        ) : (
          grouped.map(([dateKey, list]) => (
            <div key={dateKey} className="space-y-2.5">
              <div className="px-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                {formatDateGroupLabel(dateKey)}
              </div>
              <div className="space-y-2">
                {list.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
          Memuat transaksi...
        </div>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
