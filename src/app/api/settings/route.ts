import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

async function getOrCreateSettings() {
  let settings = await prisma.appSettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.appSettings.create({
      data: {
        id: 'default',
        webhookApiKey: `mk_live_${crypto.randomBytes(18).toString('hex')}`,
        defaultCurrency: 'IDR',
        timezone: 'Asia/Jakarta',
      },
    });
  }
  return settings;
}

export async function GET() {
  const settings = await getOrCreateSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const current = await getOrCreateSettings();

    const nextKey =
      body.rotateApiKey === true
        ? `mk_live_${crypto.randomBytes(18).toString('hex')}`
        : typeof body.webhookApiKey === 'string' && body.webhookApiKey.trim().length >= 12
          ? body.webhookApiKey.trim()
          : current.webhookApiKey;

    const updated = await prisma.appSettings.update({
      where: { id: 'default' },
      data: {
        webhookApiKey: nextKey,
        timezone:
          typeof body.timezone === 'string' && body.timezone.trim()
            ? body.timezone.trim()
            : current.timezone,
      },
    });

    return NextResponse.json({ settings: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update settings' },
      { status: 500 }
    );
  }
}
