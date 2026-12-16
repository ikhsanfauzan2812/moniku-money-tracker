'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Delete, X } from 'lucide-react';
import { formatIDR, parseIDRInput } from '@/lib/format';
import type { TransactionType } from '@/types/finance';
import { useFinance } from './FinanceProvider';
import { DynamicIcon } from './IconMapper';

const QUICK_CHIPS = [10000, 25000, 50000, 100000, 250000];

function toJakartaDatetimeLocal(isoOrDate?: string): string {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  const utcPlus7 = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return utcPlus7.toISOString().slice(0, 16);
}

function fromJakartaDatetimeLocal(localStr: string): string {
  if (!localStr) return new Date().toISOString();
  // Interpret YYYY-MM-DDTHH:mm as +07:00
  return new Date(`${localStr}:00+07:00`).toISOString();
}

export function QuickAddDrawer() {
  const {
    isQuickAddOpen,
    quickAddPreset,
    closeQuickAdd,
    wallets,
    categories,
    refreshAll,
  } = useFinance();

  const editingTx = quickAddPreset?.editingTx ?? null;

  const [type, setType] = useState<TransactionType>('expense');
  const [amountRaw, setAmountRaw] = useState<string>('');
  const [adminFeeRaw, setAdminFeeRaw] = useState<string>('');
  const [walletId, setWalletId] = useState<string>('');
  const [toWalletId, setToWalletId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [merchant, setMerchant] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [tagsInput, setTagsInput] = useState<string>('');
  const [occurredLocal, setOccurredLocal] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type]
  );

  useEffect(() => {
    if (!isQuickAddOpen) return;

    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setAmountRaw(String(editingTx.amount));
      setAdminFeeRaw(editingTx.adminFee > 0 ? String(editingTx.adminFee) : '');
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId ?? '');
      setCategoryId(editingTx.categoryId ?? '');
      setMerchant(editingTx.merchant ?? '');
      setNote(editingTx.note ?? '');
      setTagsInput(editingTx.tags.join(', '));
      setOccurredLocal(toJakartaDatetimeLocal(editingTx.occurredAt));
      return;
    }

    const nextType = quickAddPreset?.type ?? 'expense';
    setType(nextType);
    setAmountRaw('');
    setAdminFeeRaw('');
    const defaultWallet =
      quickAddPreset?.walletId ||
      wallets.find((w) => w.slug === 'gopay')?.id ||
      wallets[0]?.id ||
      '';
    setWalletId(defaultWallet);
    const secondWallet =
      quickAddPreset?.toWalletId ||
      wallets.find((w) => w.id !== defaultWallet)?.id ||
      '';
    setToWalletId(secondWallet);
    const firstCat = categories.find(
      (c) => c.type === (nextType === 'income' ? 'income' : 'expense')
    );
    setCategoryId(firstCat?.id ?? '');
    setMerchant('');
    setNote('');
    setTagsInput('');
    setOccurredLocal(toJakartaDatetimeLocal());
  }, [isQuickAddOpen, editingTx, quickAddPreset, wallets, categories]);

  // Keep category aligned when user toggles Expense <-> Income
  useEffect(() => {
    if (!isQuickAddOpen || type === 'transfer') return;
    const valid = filteredCategories.some((c) => c.id === categoryId);
    if (!valid) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [type, filteredCategories, categoryId, isQuickAddOpen]);

  if (!isQuickAddOpen) return null;

  const numericAmount = parseIDRInput(amountRaw);
  const numericAdminFee = parseIDRInput(adminFeeRaw);

  const addChipAmount = (delta: number) => {
    setAmountRaw(String(numericAmount + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (numericAmount <= 0) {
      setError('Masukkan nominal lebih dari Rp 0');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu');
      return;
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      setError('Dompet tujuan transfer harus berbeda dari dompet asal');
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        type,
        amount: numericAmount,
        adminFee: type === 'transfer' ? numericAdminFee : 0,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : null,
        categoryId: type === 'transfer' ? null : categoryId || null,
        merchant: merchant.trim() || null,
        note: note.trim() || null,
        tags,
        occurredAt: fromJakartaDatetimeLocal(occurredLocal),
        ...(editingTx && editingTx.reviewStatus === 'pending' ? { reviewStatus: 'approved' } : {}),
      };

      const url = editingTx ? `/api/transactions/${editingTx.id}` : '/api/transactions';
      const method = editingTx ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan transaksi');
        return;
      }

      await refreshAll();
      closeQuickAdd();
    } catch {
      setError('Terjadi kesalahan jaringan');
    } finally {
      setSubmitting(false);
    }
  };

  const typeConfig: Array<{ id: TransactionType; label: string; activeClass: string }> = [
    {
      id: 'expense',
      label: 'Keluar',
      activeClass: 'bg-rose-500 text-white shadow-sm',
    },
    {
      id: 'income',
      label: 'Masuk',
      activeClass: 'bg-emerald-500 text-white shadow-sm',
    },
    {
      id: 'transfer',
      label: 'Transfer',
      activeClass: 'bg-sky-500 text-white shadow-sm',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={closeQuickAdd}
    >
      <div
        className="pb-safe relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Grabber & Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingTx ? 'Edit Transaksi' : 'Catat Transaksi Cepat'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {type === 'transfer'
                ? 'Transfer internal tidak memengaruhi laporan pengeluaran'
                : 'Log pengeluaran atau pemasukan dalam hitungan detik'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeQuickAdd}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Segmented Type Selector */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
            {typeConfig.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setType(item.id)}
                className={`min-h-[42px] rounded-xl text-sm font-semibold transition ${
                  type === item.id
                    ? item.activeClass
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Numeric-first Amount Entry */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Nominal (IDR)
              </span>
              {numericAmount > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountRaw('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-500"
                >
                  <Delete className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-400">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="0"
                value={numericAmount > 0 ? numericAmount.toLocaleString('id-ID') : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setAmountRaw(digits);
                }}
                className="tabular-nums w-full bg-transparent text-3xl font-extrabold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 dark:text-white dark:placeholder:text-slate-700"
              />
            </div>

            {/* Quick Tap Amount Chips */}
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-0.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => addChipAmount(chip)}
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500"
                >
                  +{chip >= 1000 ? `${chip / 1000}rb` : chip}
                </button>
              ))}
            </div>
          </div>

          {/* Wallet Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {type === 'income' ? 'Masuk ke Dompet' : type === 'transfer' ? 'Dari Dompet' : 'Sumber Dompet'}
            </label>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {wallets.map((w) => {
                const selected = w.id === walletId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWalletId(w.id)}
                    className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: w.color }}
                    />
                    <span>{w.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Destination Wallet & Admin Fee for Transfer */}
          {type === 'transfer' ? (
            <div className="space-y-3 rounded-2xl border border-sky-500/20 bg-sky-500/5 p-3.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Ke Dompet Tujuan
                </label>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {wallets
                    .filter((w) => w.id !== walletId)
                    .map((w) => {
                      const selected = w.id === toWalletId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setToWalletId(w.id)}
                          className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            selected
                              ? 'border-sky-500 bg-sky-500/15 text-sky-700 ring-1 ring-sky-500 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: w.color }}
                          />
                          <span>{w.name}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Biaya Admin (opsional)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Rp 0 (misal 2500)"
                  value={numericAdminFee > 0 ? numericAdminFee.toLocaleString('id-ID') : ''}
                  onChange={(e) => setAdminFeeRaw(e.target.value.replace(/[^\d]/g, ''))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          ) : (
            /* Category Picker */
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Kategori
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {filteredCategories.map((cat) => {
                  const selected = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <DynamicIcon name={cat.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Merchant, Note & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Merchant / Judul
              </label>
              <input
                type="text"
                placeholder={type === 'transfer' ? 'Top Up GoPay' : 'Kopi Kenangan, Indomaret...'}
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Waktu (WIB)
              </label>
              <input
                type="datetime-local"
                value={occurredLocal}
                onChange={(e) => setOccurredLocal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Catatan (opsional)
              </label>
              <input
                type="text"
                placeholder="Catatan singkat..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                Tags (pisah koma)
              </label>
              <input
                type="text"
                placeholder="kopi, kantor"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Submit Footer */}
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-base font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600 active:scale-[0.99] disabled:opacity-60"
          >
            <Check className="h-5 w-5" />
            {submitting
              ? 'Menyimpan...'
              : editingTx
                ? `Simpan Perubahan (${formatIDR(numericAmount)})`
                : `Simpan ${numericAmount > 0 ? formatIDR(numericAmount) : ''}`}
          </button>
        </form>
      </div>
    </div>
  );
}
