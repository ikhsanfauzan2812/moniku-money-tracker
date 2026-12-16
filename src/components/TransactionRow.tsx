'use client';

import React, { useState } from 'react';
import { ArrowLeftRight, Check, Pencil, Sparkles, Trash2, X } from 'lucide-react';
import { formatIDR, formatTimeWIB } from '@/lib/format';
import type { TransactionDTO } from '@/types/finance';
import { useFinance } from './FinanceProvider';
import { DynamicIcon } from './IconMapper';

export function TransactionRow({
  tx,
  showActions = true,
}: {
  tx: TransactionDTO;
  showActions?: boolean;
}) {
  const { privacyMode, openQuickAdd, refreshAll } = useFinance();
  const [busy, setBusy] = useState(false);

  const isPending = tx.reviewStatus === 'pending';

  const handleReview = async (nextStatus: 'approved' | 'rejected') => {
    setBusy(true);
    try {
      await fetch(`/api/transactions/${tx.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewStatus: nextStatus }),
      });
      await refreshAll();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await fetch(`/api/transactions/${tx.id}`, { method: 'DELETE' });
      await refreshAll();
    } finally {
      setBusy(false);
    }
  };

  const title =
    tx.merchant ||
    (tx.type === 'transfer'
      ? `Transfer ke ${tx.toWallet?.name ?? 'Dompet'}`
      : tx.category?.name ?? 'Transaksi');

  const amountColor =
    tx.type === 'income'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tx.type === 'transfer'
        ? 'text-sky-600 dark:text-sky-400'
        : 'text-rose-600 dark:text-rose-400';

  const badgeBg =
    tx.type === 'transfer'
      ? '#0EA5E9'
      : tx.category?.color ?? '#64748B';

  return (
    <div
      className={`group flex flex-col gap-2.5 rounded-2xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
        isPending
          ? 'border-amber-500/40 bg-amber-500/5 dark:border-amber-500/30 dark:bg-amber-500/10'
          : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-900/90 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
          style={{ backgroundColor: badgeBg }}
        >
          {tx.type === 'transfer' ? (
            <ArrowLeftRight className="h-5 w-5" />
          ) : (
            <DynamicIcon name={tx.category?.icon} className="h-5 w-5" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {title}
            </span>
            {tx.isAutoCaptured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                <Sparkles className="h-2.5 w-2.5" /> Auto
              </span>
            )}
            {isPending && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                Pending Review
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {tx.wallet?.name ?? 'Dompet'}
              {tx.type === 'transfer' && tx.toWallet ? ` → ${tx.toWallet.name}` : ''}
            </span>
            {tx.category && <span>• {tx.category.name}</span>}
            <span>• {formatTimeWIB(tx.occurredAt)} WIB</span>
          </div>

          {tx.note && (
            <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
              {tx.note}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <div className="text-left sm:text-right">
          <div className={`tabular-nums text-sm font-extrabold ${amountColor}`}>
            {formatIDR(tx.amount, {
              masked: privacyMode,
              type: tx.type === 'transfer' ? undefined : tx.type,
            })}
          </div>
          {tx.adminFee > 0 && (
            <div className="text-[11px] text-slate-400">
              Admin: {formatIDR(tx.adminFee, { masked: privacyMode })}
            </div>
          )}
        </div>

        {showActions && (
          <div className="flex items-center gap-1">
            {isPending && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReview('approved')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-400"
                  title="Setujui transaksi"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReview('rejected')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 transition hover:bg-rose-500 hover:text-white dark:text-rose-400"
                  title="Tolak & kembalikan saldo"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => openQuickAdd({ editingTx: tx })}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Edit transaksi"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
              title="Hapus transaksi"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
