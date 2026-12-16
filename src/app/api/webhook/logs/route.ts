import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const limit = Math.min(Math.max(Number.parseInt(request.nextUrl.searchParams.get('limit') || '25', 10) || 25, 1), 100);

  const logs = await prisma.webhookLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      transaction: {
        select: {
          id: true,
          type: true,
          amount: true,
          merchant: true,
          reviewStatus: true,
        },
      },
    },
  });

  return NextResponse.json({ logs });
}
