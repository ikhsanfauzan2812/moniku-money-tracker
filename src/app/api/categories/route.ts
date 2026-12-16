import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get('type');
  const categories = await prisma.category.findMany({
    where: type === 'expense' || type === 'income' ? { type } : undefined,
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });

  const formatted = categories.map((c) => {
    let keywords: string[] = [];
    try {
      keywords = JSON.parse(c.keywords) as string[];
    } catch {
      keywords = [];
    }
    return { ...c, keywords };
  });

  return NextResponse.json({ categories: formatted });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const type = body.type === 'income' ? 'income' : 'expense';
    const icon = typeof body.icon === 'string' ? body.icon : 'tag';
    const color = typeof body.color === 'string' ? body.color : '#10B981';
    const parentId = typeof body.parentId === 'string' ? body.parentId : null;
    const keywords = Array.isArray(body.keywords)
      ? body.keywords.filter((k): k is string => typeof k === 'string')
      : [];

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'category';
    const existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        type,
        icon,
        color,
        parentId,
        keywords: JSON.stringify(keywords),
        isSystem: false,
      },
    });

    return NextResponse.json({ category: { ...category, keywords } }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create category' },
      { status: 500 }
    );
  }
}
