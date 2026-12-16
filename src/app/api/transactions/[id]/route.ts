import { NextRequest, NextResponse } from 'next/server';
import { deleteTransactionAtomic, updateTransactionAtomic } from '@/lib/finance-service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;

    const updateInput: Parameters<typeof updateTransactionAtomic>[1] = {};

    if (body.type === 'expense' || body.type === 'income' || body.type === 'transfer') {
      updateInput.type = body.type;
    }
    if (typeof body.amount === 'number') {
      updateInput.amount = Math.round(body.amount);
    }
    if (typeof body.adminFee === 'number') {
      updateInput.adminFee = Math.max(0, Math.round(body.adminFee));
    }
    if (typeof body.walletId === 'string') {
      updateInput.walletId = body.walletId;
    }
    if (body.toWalletId === null || typeof body.toWalletId === 'string') {
      updateInput.toWalletId = body.toWalletId;
    }
    if (body.categoryId === null || typeof body.categoryId === 'string') {
      updateInput.categoryId = body.categoryId;
    }
    if (body.merchant === null || typeof body.merchant === 'string') {
      updateInput.merchant = body.merchant;
    }
    if (body.note === null || typeof body.note === 'string') {
      updateInput.note = body.note;
    }
    if (Array.isArray(body.tags)) {
      updateInput.tags = body.tags.filter((t): t is string => typeof t === 'string');
    }
    if (typeof body.occurredAt === 'string' && !Number.isNaN(Date.parse(body.occurredAt))) {
      updateInput.occurredAt = new Date(body.occurredAt);
    }
    if (
      body.reviewStatus === 'approved' ||
      body.reviewStatus === 'pending' ||
      body.reviewStatus === 'rejected'
    ) {
      updateInput.reviewStatus = body.reviewStatus;
    }

    const transaction = await updateTransactionAtomic(id, updateInput);
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    return NextResponse.json({ transaction });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update transaction' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteTransactionAtomic(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: deleted.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete transaction' },
      { status: 500 }
    );
  }
}
