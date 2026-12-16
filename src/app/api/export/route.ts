import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getJakartaMonthBounds } from '@/lib/format';
import { serializeTransaction } from '@/lib/finance-service';
import { prisma } from '@/lib/prisma';

function csvEscape(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const format = sp.get('format') === 'json' ? 'json' : 'csv';
  const month = sp.get('month');
  const type = sp.get('type');
  const walletId = sp.get('walletId');

  const where: Prisma.TransactionWhereInput = {
    reviewStatus: { not: 'rejected' },
  };
  if (type && ['expense', 'income', 'transfer'].includes(type)) {
    where.type = type;
  }
  if (walletId) {
    where.OR = [{ walletId }, { toWalletId: walletId }];
  }
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const { start, end } = getJakartaMonthBounds(month);
    where.occurredAt = { gte: start, lt: end };
  }

  const rows = await prisma.transaction.findMany({
    where,
    include: { wallet: true, toWallet: true, category: true },
    orderBy: { occurredAt: 'desc' },
  });

  const serialized = rows.map(serializeTransaction);

  if (format === 'json') {
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), transactions: serialized }, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="moniku-transactions-${month || 'all'}.json"`,
      },
    });
  }

  const headers = [
    'ID',
    'OccurredAt',
    'Type',
    'AmountIDR',
    'AdminFeeIDR',
    'Wallet',
    'ToWallet',
    'Category',
    'Merchant',
    'Note',
    'Tags',
    'ReviewStatus',
    'Source',
  ];

  const lines = [headers.join(',')];
  for (const tx of serialized) {
    lines.push(
      [
        csvEscape(tx.id),
        csvEscape(tx.occurredAt),
        csvEscape(tx.type),
        csvEscape(tx.amount),
        csvEscape(tx.adminFee),
        csvEscape(tx.wallet?.name ?? tx.walletId),
        csvEscape(tx.toWallet?.name ?? ''),
        csvEscape(tx.category?.name ?? ''),
        csvEscape(tx.merchant ?? ''),
        csvEscape(tx.note ?? ''),
        csvEscape(tx.tags.join('; ')),
        csvEscape(tx.reviewStatus),
        csvEscape(tx.source),
      ].join(',')
    );
  }

  // UTF-8 BOM for clean Indonesian Excel opening
  const bom = '\uFEFF';
  return new NextResponse(bom + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="moniku-transactions-${month || 'all'}.csv"`,
    },
  });
}
