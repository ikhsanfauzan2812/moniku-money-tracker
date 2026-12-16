import type { Category, Prisma, Transaction, Wallet } from '@prisma/client';
import { prisma } from './prisma';

export interface CreateTransactionInput {
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  adminFee?: number;
  walletId: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  merchant?: string | null;
  note?: string | null;
  tags?: string[];
  occurredAt?: Date;
  isAutoCaptured?: boolean;
  reviewStatus?: 'approved' | 'pending' | 'rejected';
  source?: 'manual' | 'webhook' | 'recurring';
}

export interface UpdateTransactionInput {
  type?: 'expense' | 'income' | 'transfer';
  amount?: number;
  adminFee?: number;
  walletId?: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  merchant?: string | null;
  note?: string | null;
  tags?: string[];
  occurredAt?: Date;
  reviewStatus?: 'approved' | 'pending' | 'rejected';
}

type WalletEffect = { walletId: string; delta: number };

/**
 * Computes balance deltas for a transaction. Rejected transactions have zero balance effect.
 */
function computeBalanceEffects(tx: {
  type: string;
  amount: number;
  adminFee: number;
  walletId: string;
  toWalletId: string | null;
  reviewStatus: string;
}): WalletEffect[] {
  if (tx.reviewStatus === 'rejected') {
    return [];
  }

  if (tx.type === 'expense') {
    return [{ walletId: tx.walletId, delta: -(tx.amount + tx.adminFee) }];
  }
  if (tx.type === 'income') {
    return [{ walletId: tx.walletId, delta: tx.amount }];
  }
  if (tx.type === 'transfer') {
    const effects: WalletEffect[] = [
      { walletId: tx.walletId, delta: -(tx.amount + tx.adminFee) },
    ];
    if (tx.toWalletId) {
      effects.push({ walletId: tx.toWalletId, delta: tx.amount });
    }
    return effects;
  }
  return [];
}

async function applyWalletEffects(
  txClient: Prisma.TransactionClient,
  effects: WalletEffect[],
  multiplier: 1 | -1
) {
  const aggregated = new Map<string, number>();
  for (const eff of effects) {
    aggregated.set(eff.walletId, (aggregated.get(eff.walletId) ?? 0) + eff.delta * multiplier);
  }
  for (const [walletId, delta] of aggregated.entries()) {
    if (delta === 0) continue;
    await txClient.wallet.update({
      where: { id: walletId },
      data: { balance: { increment: delta } },
    });
  }
}

export function serializeTransaction(
  tx: Transaction & {
    wallet?: Wallet | null;
    toWallet?: Wallet | null;
    category?: Category | null;
  }
) {
  let parsedTags: string[] = [];
  try {
    parsedTags = JSON.parse(tx.tags) as string[];
  } catch {
    parsedTags = [];
  }

  return {
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    adminFee: tx.adminFee,
    walletId: tx.walletId,
    toWalletId: tx.toWalletId,
    categoryId: tx.categoryId,
    merchant: tx.merchant,
    note: tx.note,
    tags: parsedTags,
    occurredAt: tx.occurredAt.toISOString(),
    isAutoCaptured: tx.isAutoCaptured,
    reviewStatus: tx.reviewStatus,
    source: tx.source,
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
    wallet: tx.wallet
      ? {
          id: tx.wallet.id,
          name: tx.wallet.name,
          slug: tx.wallet.slug,
          type: tx.wallet.type,
          provider: tx.wallet.provider,
          color: tx.wallet.color,
          icon: tx.wallet.icon,
        }
      : undefined,
    toWallet: tx.toWallet
      ? {
          id: tx.toWallet.id,
          name: tx.toWallet.name,
          slug: tx.toWallet.slug,
          type: tx.toWallet.type,
          provider: tx.toWallet.provider,
          color: tx.toWallet.color,
          icon: tx.toWallet.icon,
        }
      : null,
    category: tx.category
      ? {
          id: tx.category.id,
          name: tx.category.name,
          slug: tx.category.slug,
          type: tx.category.type,
          icon: tx.category.icon,
          color: tx.category.color,
        }
      : null,
  };
}

export async function createTransactionAtomic(input: CreateTransactionInput) {
  if (input.amount <= 0 || !Number.isInteger(input.amount)) {
    throw new Error('Amount must be a positive integer in IDR');
  }
  if (input.type === 'transfer') {
    if (!input.toWalletId) {
      throw new Error('Destination wallet (toWalletId) is required for transfers');
    }
    if (input.toWalletId === input.walletId) {
      throw new Error('Source and destination wallets must be different');
    }
  }

  return prisma.$transaction(async (txClient) => {
    const created = await txClient.transaction.create({
      data: {
        type: input.type,
        amount: input.amount,
        adminFee: input.adminFee ?? 0,
        walletId: input.walletId,
        toWalletId: input.type === 'transfer' ? (input.toWalletId ?? null) : null,
        categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
        merchant: input.merchant?.trim() || null,
        note: input.note?.trim() || null,
        tags: JSON.stringify(input.tags ?? []),
        occurredAt: input.occurredAt ?? new Date(),
        isAutoCaptured: input.isAutoCaptured ?? false,
        reviewStatus: input.reviewStatus ?? 'approved',
        source: input.source ?? 'manual',
      },
      include: {
        wallet: true,
        toWallet: true,
        category: true,
      },
    });

    const effects = computeBalanceEffects(created);
    await applyWalletEffects(txClient, effects, 1);

    return serializeTransaction(created);
  });
}

export async function updateTransactionAtomic(id: string, input: UpdateTransactionInput) {
  return prisma.$transaction(async (txClient) => {
    const existing = await txClient.transaction.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    const nextType = input.type ?? existing.type;
    const nextAmount = input.amount ?? existing.amount;
    const nextAdminFee = input.adminFee ?? existing.adminFee;
    const nextWalletId = input.walletId ?? existing.walletId;
    const nextToWalletId =
      nextType === 'transfer'
        ? (input.toWalletId !== undefined ? input.toWalletId : existing.toWalletId)
        : null;
    const nextCategoryId =
      nextType === 'transfer'
        ? null
        : (input.categoryId !== undefined ? input.categoryId : existing.categoryId);

    if (nextAmount <= 0 || !Number.isInteger(nextAmount)) {
      throw new Error('Amount must be a positive integer in IDR');
    }
    if (nextType === 'transfer' && (!nextToWalletId || nextToWalletId === nextWalletId)) {
      throw new Error('Transfer requires a distinct destination wallet');
    }

    // Reverse old effects first
    const oldEffects = computeBalanceEffects(existing);
    await applyWalletEffects(txClient, oldEffects, -1);

    const updated = await txClient.transaction.update({
      where: { id },
      data: {
        type: nextType,
        amount: nextAmount,
        adminFee: nextAdminFee,
        walletId: nextWalletId,
        toWalletId: nextToWalletId,
        categoryId: nextCategoryId,
        merchant: input.merchant !== undefined ? input.merchant?.trim() || null : existing.merchant,
        note: input.note !== undefined ? input.note?.trim() || null : existing.note,
        tags: input.tags !== undefined ? JSON.stringify(input.tags) : existing.tags,
        occurredAt: input.occurredAt ?? existing.occurredAt,
        reviewStatus: input.reviewStatus ?? existing.reviewStatus,
      },
      include: {
        wallet: true,
        toWallet: true,
        category: true,
      },
    });

    // Apply new effects
    const newEffects = computeBalanceEffects(updated);
    await applyWalletEffects(txClient, newEffects, 1);

    return serializeTransaction(updated);
  });
}

export async function deleteTransactionAtomic(id: string) {
  return prisma.$transaction(async (txClient) => {
    const existing = await txClient.transaction.findUnique({ where: { id } });
    if (!existing) {
      return null;
    }

    const oldEffects = computeBalanceEffects(existing);
    await applyWalletEffects(txClient, oldEffects, -1);

    await txClient.transaction.delete({ where: { id } });
    return { id: existing.id };
  });
}
