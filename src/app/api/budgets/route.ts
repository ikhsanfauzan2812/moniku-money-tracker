import { NextRequest, NextResponse } from 'next/server';
import { getCurrentJakartaMonth, getJakartaDateKey, getJakartaMonthBounds } from '@/lib/format';
import { prisma } from '@/lib/prisma';

function getRemainingDaysInMonth(month: string): number {
  const [yStr, mStr] = month.split('-');
  const year = Number.parseInt(yStr, 10);
  const monthIdx = Number.parseInt(mStr, 10);
  const daysInMonth = new Date(Date.UTC(year, monthIdx, 0)).getUTCDate();
  const todayKey = getJakartaDateKey(new Date());
  const currentMonth = todayKey.slice(0, 7);

  if (month === currentMonth) {
    const todayDay = Number.parseInt(todayKey.slice(8, 10), 10);
    return Math.max(1, daysInMonth - todayDay + 1);
  }
  if (month > currentMonth) {
    return daysInMonth;
  }
  return 1;
}

export async function GET(request: NextRequest) {
  const monthParam = request.nextUrl.searchParams.get('month');
  const month = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : getCurrentJakartaMonth();
  const { start, end } = getJakartaMonthBounds(month);

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { month },
      include: { category: true },
      orderBy: { limitAmount: 'desc' },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        type: 'expense',
        reviewStatus: { not: 'rejected' },
        occurredAt: { gte: start, lt: end },
        categoryId: { not: null },
      },
      _sum: { amount: true, adminFee: true },
    }),
  ]);

  const spentMap = new Map<string, number>();
  for (const row of expenses) {
    if (!row.categoryId) continue;
    spentMap.set(row.categoryId, (row._sum.amount ?? 0) + (row._sum.adminFee ?? 0));
  }

  const remainingDays = getRemainingDaysInMonth(month);

  const enriched = budgets.map((b) => {
    const spent = spentMap.get(b.categoryId) ?? 0;
    const remaining = b.limitAmount - spent;
    const percentage = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 1000) / 10 : 0;
    let status: 'safe' | 'warning' | 'over' = 'safe';
    if (percentage > 90) status = 'over';
    else if (percentage >= b.alertThreshold) status = 'warning';

    const dailySafeToSpend = remaining > 0 ? Math.floor(remaining / remainingDays) : 0;

    return {
      id: b.id,
      categoryId: b.categoryId,
      month: b.month,
      limitAmount: b.limitAmount,
      alertThreshold: b.alertThreshold,
      spent,
      remaining,
      percentage,
      status,
      dailySafeToSpend,
      category: {
        id: b.category.id,
        name: b.category.name,
        slug: b.category.slug,
        icon: b.category.icon,
        color: b.category.color,
      },
    };
  });

  const totalLimit = enriched.reduce((sum, b) => sum + b.limitAmount, 0);
  const totalSpent = enriched.reduce((sum, b) => sum + b.spent, 0);

  return NextResponse.json({
    month,
    remainingDays,
    totalLimit,
    totalSpent,
    budgets: enriched,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const categoryId = typeof body.categoryId === 'string' ? body.categoryId : '';
    const month =
      typeof body.month === 'string' && /^\d{4}-\d{2}$/.test(body.month)
        ? body.month
        : getCurrentJakartaMonth();
    const limitAmount = typeof body.limitAmount === 'number' ? Math.round(body.limitAmount) : 0;
    const alertThreshold =
      typeof body.alertThreshold === 'number'
        ? Math.min(95, Math.max(10, Math.round(body.alertThreshold)))
        : 75;

    if (!categoryId || limitAmount <= 0) {
      return NextResponse.json(
        { error: 'categoryId and positive limitAmount are required' },
        { status: 400 }
      );
    }

    const budget = await prisma.budget.upsert({
      where: { categoryId_month: { categoryId, month } },
      update: { limitAmount, alertThreshold },
      create: { categoryId, month, limitAmount, alertThreshold },
      include: { category: true },
    });

    return NextResponse.json({ budget }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save budget' },
      { status: 500 }
    );
  }
}
