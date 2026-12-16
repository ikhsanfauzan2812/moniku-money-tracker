'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactIDR, formatIDR } from '@/lib/format';
import type { AnalyticsResponse } from '@/types/finance';
import { useFinance } from './FinanceProvider';

const TYPE_COLORS: Record<string, string> = {
  bank: '#3B82F6',
  ewallet: '#00AED6',
  cash: '#10B981',
  investment: '#8B5CF6',
};

export function CashflowTrendCard({
  trend,
}: {
  trend: AnalyticsResponse['cashflowTrend'];
}) {
  const { privacyMode } = useFinance();
  const [mounted, setMounted] = useState(false);
  const [granularity, setGranularity] = useState<'weekly' | 'daily'>('weekly');

  useEffect(() => {
    setMounted(true);
  }, []);

  const chartData = useMemo(() => {
    if (granularity === 'daily') {
      return trend;
    }
    // Group into Weeks (M1: 1-7, M2: 8-14, M3: 15-21, M4: 22-end)
    const buckets = [
      { label: 'Mg 1', income: 0, expense: 0 },
      { label: 'Mg 2', income: 0, expense: 0 },
      { label: 'Mg 3', income: 0, expense: 0 },
      { label: 'Mg 4', income: 0, expense: 0 },
    ];
    trend.forEach((d, idx) => {
      const bucketIdx = Math.min(3, Math.floor(idx / 7));
      buckets[bucketIdx].income += d.income;
      buckets[bucketIdx].expense += d.expense;
    });
    return buckets;
  }, [trend, granularity]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Tren Cashflow
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pemasukan vs Pengeluaran (tidak termasuk transfer)
          </p>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setGranularity('weekly')}
            className={`rounded-lg px-2.5 py-1 transition ${
              granularity === 'weekly'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Mingguan
          </button>
          <button
            type="button"
            onClick={() => setGranularity('daily')}
            className={`rounded-lg px-2.5 py-1 transition ${
              granularity === 'daily'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Harian
          </button>
        </div>
      </div>

      <div className="h-64 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.18} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#94A3B8' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                tickFormatter={(v: number) =>
                  privacyMode ? '•••' : formatCompactIDR(v).replace('Rp ', '')
                }
              />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.1)' }}
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                formatter={(value: number, name: string) => [
                  formatIDR(value, { masked: privacyMode }),
                  name === 'income' ? 'Pemasukan' : 'Pengeluaran',
                ]}
              />
              <Bar dataKey="income" name="income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Bar dataKey="expense" name="expense" fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/50" />
        )}
      </div>
    </div>
  );
}

export function CategoryBreakdownCard({
  breakdown,
  totalExpense,
}: {
  breakdown: AnalyticsResponse['categoryBreakdown'];
  totalExpense: number;
}) {
  const { privacyMode } = useFinance();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Pengeluaran per Kategori
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total: {formatIDR(totalExpense, { masked: privacyMode })}
          </p>
        </div>
      </div>

      {breakdown.length === 0 ? (
        <div className="flex h-52 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Belum ada pengeluaran di bulan ini
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="h-48 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {breakdown.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #1E293B',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F8FAFC',
                    }}
                    formatter={(value: number) => formatIDR(value, { masked: privacyMode })}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-full bg-slate-100 dark:bg-slate-800/50" />
            )}
          </div>

          <div className="space-y-2.5">
            {breakdown.slice(0, 6).map((item) => (
              <div key={item.categoryId} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {item.name}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatCompactIDR(item.amount, privacyMode)}
                  </span>
                  <span className="ml-1.5 text-[11px] text-slate-400">{item.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function WalletDistributionCard({
  distribution,
  totalBalance,
}: {
  distribution: AnalyticsResponse['walletDistribution'];
  totalBalance: number;
}) {
  const { privacyMode } = useFinance();

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Distribusi Aset & Dompet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Net Saldo: {formatIDR(totalBalance, { masked: privacyMode })}
        </p>
      </div>

      {/* Stacked Ratio Bar */}
      <div className="mb-5 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {distribution.map((item) => (
          <div
            key={item.type}
            style={{
              width: `${Math.max(item.percentage, 2)}%`,
              backgroundColor: TYPE_COLORS[item.type] || '#10B981',
            }}
            title={`${item.label}: ${item.percentage}%`}
          />
        ))}
      </div>

      <div className="space-y-3">
        {distribution.map((item) => {
          const color = TYPE_COLORS[item.type] || '#10B981';
          return (
            <div key={item.type} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-md" style={{ backgroundColor: color }} />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
              <div className="text-right">
                <div className="tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatIDR(item.amount, { masked: privacyMode })}
                </div>
                <div className="text-[11px] text-slate-400">{item.percentage}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
