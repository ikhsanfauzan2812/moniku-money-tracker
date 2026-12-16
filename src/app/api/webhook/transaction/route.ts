import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createTransactionAtomic } from '@/lib/finance-service';
import { prisma } from '@/lib/prisma';
import { parseWebhookPayload } from '@/lib/webhook-parser';

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = bearerMatch?.[1]?.trim() || '';

  const settings = await prisma.appSettings.findUnique({ where: { id: 'default' } });
  if (!settings || !token || !timingSafeMatch(token, settings.webhookApiKey)) {
    return NextResponse.json(
      { ok: false, error: 'Unauthorized: invalid or missing Bearer API key' },
      { status: 401 }
    );
  }

  let rawBodyText = '';
  let payload: Record<string, unknown> = {};
  try {
    rawBodyText = await request.text();
    const parsedJson = JSON.parse(rawBodyText) as unknown;
    if (parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
      payload = parsedJson as Record<string, unknown>;
    } else {
      payload = { text: rawBodyText };
    }
  } catch {
    payload = { text: rawBodyText };
  }

  const source =
    typeof payload.source === 'string' && payload.source.trim()
      ? payload.source.trim()
      : 'ios-shortcuts';

  const [wallets, categories] = await Promise.all([
    prisma.wallet.findMany({ where: { isArchived: false }, orderBy: { sortOrder: 'asc' } }),
    prisma.category.findMany(),
  ]);

  const parsed = parseWebhookPayload(payload, wallets, categories);

  if (!parsed.amount || !parsed.walletId) {
    const failedLog = await prisma.webhookLog.create({
      data: {
        source,
        rawPayload: rawBodyText || JSON.stringify(payload),
        extractedText: parsed.extractedText,
        parsedData: JSON.stringify(parsed),
        status: 'failed',
        errorMessage: !parsed.amount
          ? 'Could not extract a valid IDR amount from payload'
          : 'No active wallet available to assign transaction',
      },
    });

    return NextResponse.json(
      {
        ok: false,
        logId: failedLog.id,
        error: failedLog.errorMessage,
        parsed,
      },
      { status: 422 }
    );
  }

  const autoApprove = payload.autoApprove === true;

  const transaction = await createTransactionAtomic({
    type: parsed.type,
    amount: parsed.amount,
    adminFee: 0,
    walletId: parsed.walletId,
    toWalletId: parsed.toWalletId,
    categoryId: parsed.categoryId,
    merchant: parsed.merchant,
    note: parsed.note,
    tags: ['auto-captured', source],
    occurredAt: parsed.occurredAt,
    isAutoCaptured: true,
    reviewStatus: autoApprove ? 'approved' : 'pending',
    source: 'webhook',
  });

  const successLog = await prisma.webhookLog.create({
    data: {
      source,
      rawPayload: rawBodyText || JSON.stringify(payload),
      extractedText: parsed.extractedText,
      parsedData: JSON.stringify(parsed),
      status: 'success',
      transactionId: transaction.id,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      logId: successLog.id,
      transaction,
      parsed: {
        confidence: parsed.confidence,
        matchedWallet: parsed.walletName,
        matchedCategory: parsed.categoryName,
        amount: parsed.amount,
        type: parsed.type,
        merchant: parsed.merchant,
      },
    },
    { status: 201 }
  );
}
