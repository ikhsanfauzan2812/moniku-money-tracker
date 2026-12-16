'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Plus, Settings, Trash2, X } from 'lucide-react';
import { useFinance } from '@/components/FinanceProvider';
import { getWalletShortBadge, getWalletTypeLabel } from '@/components/IconMapper';
import { formatIDR, parseIDRInput } from '@/lib/format';
import type { WalletType } from '@/types/finance';

const WALLET_PRESETS = [
  { name: 'GoPay', type: 'ewallet' as WalletType, provider: 'gopay', color: '#00AED6' },
  { name: 'OVO', type: 'ewallet' as WalletType, provider: 'ovo', color: '#4C3494' },
  { name: 'DANA', type: 'ewallet' as WalletType, provider: 'dana', color: '#118EEA' },
  { name: 'ShopeePay', type: 'ewallet' as WalletType, provider: 'shopeepay', color: '#EE4D2D' },
  { name: 'Bank BCA', type: 'bank' as WalletType, provider: 'bca', color: '#0060AF' },
  { name: 'Bank Mandiri', type: 'bank' as WalletType, provider: 'mandiri', color: '#003D79' },
  { name: 'Bank BNI', type: 'bank' as WalletType, provider: 'bni', color: '#F97316' },
  { name: 'Bank BRI', type: 'bank' as WalletType, provider: 'bri', color: '#00529C' },
  { name: 'Bank Jago', type: 'bank' as WalletType, provider: 'jago', color: '#F59E0B' },
  { name: 'SeaBank', type: 'bank' as WalletType, provider: 'seabank', color: '#FF6B00' },
];

export default function WalletsPage() {
  const { wallets, totalBalance, privacyMode, openQuickAdd, refreshAll } = useFinance();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('ewallet');
  const [provider, setProvider] = useState('custom');
  const [color, setColor] = useState('#10B981');
  const [balanceRaw, setBalanceRaw] = useState('');
  const [saving, setSaving] = useState(false);

  const grouped = useMemo(() => {
    const order: WalletType[] = ['bank', 'ewallet', 'cash', 'investment'];
    return order
      .map((t) => ({
        type: t,
        label: getWalletTypeLabel(t),
        items: wallets.filter((w) => w.type === t),
      }))
      .filter((g) => g.items.length > 0);
  }, [wallets]);

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          type,
          provider,
          color,
          balance: parseIDRInput(balanceRaw),
          icon: type === 'bank' ? 'landmark' : type === 'ewallet' ? 'smartphone' : 'wallet',
        }),
      });
      if (res.ok) {
        await refreshAll();
        setIsAddOpen(false);
        setName('');
        setBalanceRaw('');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id: string) => {
    await fetch(`/api/wallets/${id}`, { method: 'DELETE' });
    await refreshAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
            Dompet & Rekening
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Saldo Bersih:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {formatIDR(totalBalance, { masked: privacyMode })}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/settings"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Settings className="h-3.5 w-3.5" /> Pengaturan & Shortcuts
          </Link>
          <button
            type="button"
            onClick={() => openQuickAdd({ type: 'transfer' })}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Transfer Saldo
          </button>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" /> Tambah Dompet
          </button>
        </div>
      </div>

      {grouped.map((group) => {
        const groupSum = group.items.reduce((s, w) => s + w.balance, 0);
        return (
          <section key={group.type} className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {group.label} ({group.items.length})
              </h2>
              <span className="tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300">
                {formatIDR(groupSum, { masked: privacyMode })}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((w) => (
                <div
                  key={w.id}
                  className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{ backgroundColor: w.color }}
                  />
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-2xl text-xs font-extrabold text-white shadow-xs"
                        style={{ backgroundColor: w.color }}
                      >
                        {getWalletShortBadge(w.provider, w.name)}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {w.name}
                        </div>
                        <div className="text-xs text-slate-400">{getWalletTypeLabel(w.type)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleArchive(w.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      title="Arsipkan dompet"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="tabular-nums mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
                    {formatIDR(w.balance, { masked: privacyMode })}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openQuickAdd({ type: 'expense', walletId: w.id })}
                      className="min-h-[38px] flex-1 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      - Catat Keluar
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickAdd({ type: 'transfer', walletId: w.id })}
                      className="min-h-[38px] flex-1 rounded-xl bg-sky-500/10 px-3 text-xs font-bold text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
                    >
                      Transfer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {/* Add Wallet Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="pb-safe w-full rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tambah Dompet Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Preset Populer Indonesia
              </div>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {WALLET_PRESETS.map((p) => (
                  <button
                    key={p.provider}
                    type="button"
                    onClick={() => {
                      setName(p.name);
                      setType(p.type);
                      setProvider(p.provider);
                      setColor(p.color);
                    }}
                    className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:text-slate-200"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateWallet} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Nama Dompet
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bank BNI / Tabungan Nikah"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Tipe</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as WalletType)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="ewallet">E-Wallet</option>
                    <option value="bank">Bank</option>
                    <option value="cash">Tunai</option>
                    <option value="investment">Investasi</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Warna</label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-[44px] w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Saldo Awal (IDR)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={
                    parseIDRInput(balanceRaw) > 0
                      ? parseIDRInput(balanceRaw).toLocaleString('id-ID')
                      : ''
                  }
                  onChange={(e) => setBalanceRaw(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="0"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] w-full rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-600 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Dompet'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
