'use client';

import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useFinance } from '@/components/FinanceProvider';
import { DynamicIcon } from '@/components/IconMapper';
import { formatIDR, formatMonthLabel, parseIDRInput } from '@/lib/format';

export default function BudgetsPage() {
  const {
    activeMonth,
    budgets,
    budgetSummary,
    categories,
    privacyMode,
    refreshAll,
  } = useFinance();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState('');
  const [limitRaw, setLimitRaw] = useState('');
  const [threshold, setThreshold] = useState(75);
  const [saving, setSaving] = useState(false);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const openUpsertModal = (catId?: string, existingLimit?: number) => {
    setSelectedCatId(catId || expenseCategories[0]?.id || '');
    setLimitRaw(existingLimit ? String(existingLimit) : '1000000');
    setThreshold(75);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitAmount = parseIDRInput(limitRaw);
    if (!selectedCatId || limitAmount <= 0) return;

    setSaving(true);
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: selectedCatId,
          month: activeMonth,
          limitAmount,
          alertThreshold: threshold,
        }),
      });
      if (res.ok) {
        await refreshAll();
        setIsModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/budgets/${id}`, { method: 'DELETE' });
    await refreshAll();
  };

  const overallPct =
    budgetSummary.totalLimit > 0
      ? Math.round((budgetSummary.totalSpent / budgetSummary.totalLimit) * 1000) / 10
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
            Anggaran Bulanan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Periode {formatMonthLabel(activeMonth)} • Sisa {budgetSummary.remainingDays} hari lagi
          </p>
        </div>
        <button
          type="button"
          onClick={() => openUpsertModal()}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" /> Atur Anggaran
        </button>
      </div>

      {/* Overall Summary Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <div className="text-xs font-semibold text-slate-400">Total Limit Anggaran</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {formatIDR(budgetSummary.totalLimit, { masked: privacyMode })}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400">Total Terpakai</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-rose-600 dark:text-rose-400">
              {formatIDR(budgetSummary.totalSpent, { masked: privacyMode })}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400">Sisa Anggaran</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatIDR(budgetSummary.totalLimit - budgetSummary.totalSpent, {
                masked: privacyMode,
              })}
            </div>
          </div>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${
              overallPct > 90
                ? 'bg-rose-500'
                : overallPct >= 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(100, overallPct)}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-xs text-slate-400">
          <span>Pemakaian total: {overallPct}%</span>
          <span>Target aman &lt; 75% • Waspada 75–90% • Over &gt; 90%</span>
        </div>
      </div>

      {/* Category Budget Cards */}
      {budgets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Belum ada batas anggaran untuk {formatMonthLabel(activeMonth)}. Klik{' '}
          <strong>Atur Anggaran</strong> untuk memulai.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const barClass =
              b.status === 'over'
                ? 'bg-rose-500'
                : b.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const statusText =
              b.status === 'over'
                ? 'Melebihi Batas'
                : b.status === 'warning'
                  ? 'Mendekati Limit'
                  : 'Aman';
            const badgeClass =
              b.status === 'over'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : b.status === 'warning'
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';

            return (
              <div
                key={b.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
                      style={{ backgroundColor: b.category.color }}
                    >
                      <DynamicIcon name={b.category.icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {b.category.name}
                      </h3>
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
                        {statusText} ({b.percentage}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openUpsertModal(b.categoryId, b.limitAmount)}
                      className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      title="Hapus budget"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between text-xs">
                  <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatIDR(b.spent, { masked: privacyMode })}
                  </span>
                  <span className="tabular-nums text-slate-400">
                    dari {formatIDR(b.limitAmount, { masked: privacyMode })}
                  </span>
                </div>

                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${barClass}`}
                    style={{ width: `${Math.min(100, b.percentage)}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">
                    {b.remaining >= 0
                      ? `Sisa: ${formatIDR(b.remaining, { masked: privacyMode })}`
                      : `Over: ${formatIDR(Math.abs(b.remaining), { masked: privacyMode })}`}
                  </span>
                  <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                    Aman/hari: {formatIDR(b.dailySafeToSpend, { masked: privacyMode })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upsert Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="pb-safe w-full rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Atur Batas Anggaran
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Kategori Pengeluaran
                </label>
                <select
                  value={selectedCatId}
                  onChange={(e) => setSelectedCatId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Limit Bulanan (IDR)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={
                    parseIDRInput(limitRaw) > 0
                      ? parseIDRInput(limitRaw).toLocaleString('id-ID')
                      : ''
                  }
                  onChange={(e) => setLimitRaw(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="1.500.000"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Ambang Peringatan ({threshold}%)
                </label>
                <input
                  type="range"
                  min={50}
                  max={90}
                  step={5}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] w-full rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-600 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Anggaran'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
