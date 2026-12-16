import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;

    const existing = await prisma.wallet.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }

    const wallet = await prisma.wallet.update({
      where: { id },
      data: {
        name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
        type:
          typeof body.type === 'string' && ['ewallet', 'bank', 'cash', 'investment'].includes(body.type)
            ? body.type
            : existing.type,
        balance: typeof body.balance === 'number' ? Math.round(body.balance) : existing.balance,
        color: typeof body.color === 'string' ? body.color : existing.color,
        icon: typeof body.icon === 'string' ? body.icon : existing.icon,
        includeInTotal:
          typeof body.includeInTotal === 'boolean' ? body.includeInTotal : existing.includeInTotal,
        isArchived: typeof body.isArchived === 'boolean' ? body.isArchived : existing.isArchived,
      },
    });

    return NextResponse.json({ wallet });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update wallet' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const txCount = await prisma.transaction.count({
      where: { OR: [{ walletId: id }, { toWalletId: id }] },
    });

    if (txCount > 0) {
      // Soft-archive instead of deleting to preserve historical integrity
      const archived = await prisma.wallet.update({
        where: { id },
        data: { isArchived: true, includeInTotal: false },
      });
      return NextResponse.json({ archived: true, wallet: archived });
    }

    await prisma.wallet.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete wallet' },
      { status: 500 }
    );
  }
}
