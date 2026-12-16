import { NextRequest, NextResponse } from 'next/server';
import {
  getCurrentJakartaMonth,
  getJakartaDateKey,
  getJakartaMonthBounds,
  getPreviousMonth,
} from '@/lib/format';
import { prisma } from '@/lib/prisma';

function calcDeltaPct(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

const WALLET_TYPE_LABELS: Record<string, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai',
  investment: 'Investasi',
};

export async function GET(request: NextRequest) {
  const monthParam = request.nextUrl.searchParams.get('month');
  const month = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : getCurrentJakartaMonth();
  const prevMonth = getPreviousMonth(month);

  const { start, end } = getJakartaMonthBounds(month);
  const { start: prevStart, end: prevEnd } = getJakartaMonthBounds(prevMonth);

  const [wallets, currentTxs, prevTxs, pendingReviewCount] = await Promise.all([
    prisma.wallet.findMany({ where: { isArchived: false } }),
    prisma.transaction.findMany({
      where: {
        reviewStatus: { not: 'rejected' },
        type: { in: ['income', 'expense'] },
        occurredAt: { gte: start, lt: end },
      },
      include: { category: true },
      orderBy: { occurredAt: 'asc' },
    }),
    prisma.transaction.findMany({
      where: {
        reviewStatus: { not: 'rejected' },
        type: { in: ['income', 'expense'] },
        occurredAt: { gte: prevStart, lt: prevEnd },
      },
      select: { type: true, amount: true, adminFee: true },
    }),
    prisma.transaction.count({ where: { reviewStatus: 'pending' } }),
  ]);

  const totalBalance = wallets
    .filter((w) => w.includeInTotal)
    .reduce((sum, w) => sum + w.balance, 0);

  let monthlyIncome = 0;
  let monthlyExpense = 0;

  // Build daily map across days of the month
  const [yStr, mStr] = month.split('-');
  const daysInMonth = new Date(
    Date.UTC(Number.parseInt(yStr, 10), Number.parseInt(mStr, 10), 0)
  ).getUTCDate();

  const dailyMap = new Map<string, { income: number; expense: number }>();
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${month}-${String(d).padStart(2, '0')}`;
    dailyMap.set(key, { income: 0, expense: 0 });
  }

  const categoryTotals = new Map<
    string,
    { categoryId: string; name: string; color: string; icon: string; amount: number }
  >();

  for (const tx of currentTxs) {
    const dayKey = getJakartaDateKey(tx.occurredAt);
    const bucket = dailyMap.get(dayKey);
    if (tx.type === 'income') {
      monthlyIncome += tx.amount;
      if (bucket) bucket.income += tx.amount;
    } else if (tx.type === 'expense') {
      const totalOut = tx.amount + tx.adminFee;
      monthlyExpense += totalOut;
      if (bucket) bucket.expense += totalOut;

      const catId = tx.category?.id ?? 'uncategorized';
      const existing = categoryTotals.get(catId) ?? {
        categoryId: catId,
        name: tx.category?.name ?? 'Lainnya',
        color: tx.category?.color ?? '#64748B',
        icon: tx.category?.icon ?? 'tag',
        amount: 0,
      };
      existing.amount += totalOut;
      categoryTotals.set(catId, existing);
    }
  }

  let prevIncome = 0;
  let prevExpense = 0;
  for (const tx of prevTxs) {
    if (tx.type === 'income') prevIncome += tx.amount;
    if (tx.type === 'expense') prevExpense += tx.amount + tx.adminFee;
  }

  const netCashflow = monthlyIncome - monthlyExpense;
  const prevNet = prevIncome - prevExpense;

  const cashflowTrend = Array.from(dailyMap.entries()).map(([date, val]) => ({
    date,
    label: date.slice(8, 10),
    income: val.income,
    expense: val.expense,
  }));

  const categoryBreakdown = Array.from(categoryTotals.values())
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({
      ...c,
      percentage: monthlyExpense > 0 ? Math.round((c.amount / monthlyExpense) * 1000) / 10 : 0,
    }));

  const walletByType = new Map<string, number>();
  let positiveWalletSum = 0;
  for (const w of wallets) {
    if (!w.includeInTotal) continue;
    const val = Math.max(0, w.balance);
    positiveWalletSum += val;
    walletByType.set(w.type, (walletByType.get(w.type) ?? 0) + val);
  }

  const walletDistribution = Array.from(walletByType.entries())
    .map(([type, amount]) => ({
      type,
      label: WALLET_TYPE_LABELS[type] ?? type,
      amount,
      percentage: positiveWalletSum > 0 ? Math.round((amount / positiveWalletSum) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return NextResponse.json({
    month,
    summary: {
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      netCashflow,
      incomeDeltaPct: calcDeltaPct(monthlyIncome, prevIncome),
      expenseDeltaPct: calcDeltaPct(monthlyExpense, prevExpense),
      netDeltaPct: calcDeltaPct(netCashflow, prevNet),
      pendingReviewCount,
    },
    cashflowTrend,
    categoryBreakdown,
    walletDistribution,
  });
}
