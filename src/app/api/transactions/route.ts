import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getJakartaMonthBounds } from '@/lib/format';
import { createTransactionAtomic, serializeTransaction } from '@/lib/finance-service';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const search = sp.get('search')?.trim() || '';
  const type = sp.get('type');
  const walletId = sp.get('walletId');
  const categoryId = sp.get('categoryId');
  const reviewStatus = sp.get('reviewStatus');
  const month = sp.get('month');
  const from = sp.get('from');
  const to = sp.get('to');
  const limit = Math.min(Math.max(Number.parseInt(sp.get('limit') || '100', 10) || 100, 1), 500);

  const where: Prisma.TransactionWhereInput = {};

  if (type && ['expense', 'income', 'transfer'].includes(type)) {
    where.type = type;
  }
  if (walletId) {
    where.OR = [{ walletId }, { toWalletId: walletId }];
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }
  if (reviewStatus && ['approved', 'pending', 'rejected'].includes(reviewStatus)) {
    where.reviewStatus = reviewStatus;
  } else {
    where.reviewStatus = { not: 'rejected' };
  }

  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const { start, end } = getJakartaMonthBounds(month);
    where.occurredAt = { gte: start, lt: end };
  } else if (from || to) {
    where.occurredAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }

  if (search) {
    const searchFilter: Prisma.TransactionWhereInput[] = [
      { merchant: { contains: search, mode: 'insensitive' } },
      { note: { contains: search, mode: 'insensitive' } },
      { tags: { contains: search, mode: 'insensitive' } },
    ];
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchFilter }];
      delete where.OR;
    } else {
      where.OR = searchFilter;
    }
  }

  const [transactions, pendingReviewCount] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { wallet: true, toWallet: true, category: true },
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    }),
    prisma.transaction.count({ where: { reviewStatus: 'pending' } }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of transactions) {
    if (tx.reviewStatus === 'rejected') continue;
    if (tx.type === 'income') totalIncome += tx.amount;
    if (tx.type === 'expense') totalExpense += tx.amount + tx.adminFee;
  }

  return NextResponse.json({
    transactions: transactions.map(serializeTransaction),
    totals: {
      income: totalIncome,
      expense: totalExpense,
      net: totalIncome - totalExpense,
      count: transactions.length,
    },
    pendingReviewCount,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const type = body.type;
    if (type !== 'expense' && type !== 'income' && type !== 'transfer') {
      return NextResponse.json({ error: 'Invalid transaction type' }, { status: 400 });
    }

    const amount = typeof body.amount === 'number' ? Math.round(body.amount) : 0;
    const adminFee = typeof body.adminFee === 'number' ? Math.max(0, Math.round(body.adminFee)) : 0;
    const walletId = typeof body.walletId === 'string' ? body.walletId : '';
    const toWalletId = typeof body.toWalletId === 'string' ? body.toWalletId : null;
    const categoryId = typeof body.categoryId === 'string' ? body.categoryId : null;
    const merchant = typeof body.merchant === 'string' ? body.merchant : null;
    const note = typeof body.note === 'string' ? body.note : null;
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === 'string')
      : [];
    const occurredAt =
      typeof body.occurredAt === 'string' && !Number.isNaN(Date.parse(body.occurredAt))
        ? new Date(body.occurredAt)
        : new Date();

    if (!walletId) {
      return NextResponse.json({ error: 'walletId is required' }, { status: 400 });
    }
    if (amount <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
    }

    const transaction = await createTransactionAtomic({
      type,
      amount,
      adminFee,
      walletId,
      toWalletId,
      categoryId,
      merchant,
      note,
      tags,
      occurredAt,
      isAutoCaptured: false,
      reviewStatus: 'approved',
      source: 'manual',
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create transaction' },
      { status: 400 }
    );
  }
}
