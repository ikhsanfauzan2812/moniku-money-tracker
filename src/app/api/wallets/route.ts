import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const includeArchived = request.nextUrl.searchParams.get('includeArchived') === 'true';

  const wallets = await prisma.wallet.findMany({
    where: includeArchived ? undefined : { isArchived: false },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });

  const totalBalance = wallets
    .filter((w) => !w.isArchived && w.includeInTotal)
    .reduce((sum, w) => sum + w.balance, 0);

  return NextResponse.json({ wallets, totalBalance });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const type = typeof body.type === 'string' ? body.type : 'ewallet';
    const provider = typeof body.provider === 'string' ? body.provider : 'custom';
    const balance = typeof body.balance === 'number' ? Math.round(body.balance) : 0;
    const color = typeof body.color === 'string' ? body.color : '#10B981';
    const icon = typeof body.icon === 'string' ? body.icon : 'wallet';
    const includeInTotal = typeof body.includeInTotal === 'boolean' ? body.includeInTotal : true;

    if (!name) {
      return NextResponse.json({ error: 'Wallet name is required' }, { status: 400 });
    }
    if (!['ewallet', 'bank', 'cash', 'investment'].includes(type)) {
      return NextResponse.json({ error: 'Invalid wallet type' }, { status: 400 });
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'wallet';
    const existing = await prisma.wallet.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const maxOrder = await prisma.wallet.aggregate({ _max: { sortOrder: true } });

    const wallet = await prisma.wallet.create({
      data: {
        name,
        slug,
        type,
        provider,
        balance,
        color,
        icon,
        includeInTotal,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return NextResponse.json({ wallet }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create wallet' },
      { status: 500 }
    );
  }
}
