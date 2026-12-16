import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_WALLETS = [
  {
    name: 'Bank BCA',
    slug: 'bca',
    type: 'bank',
    provider: 'bca',
    balance: 14500000,
    color: '#0060AF',
    icon: 'landmark',
    includeInTotal: true,
    sortOrder: 1,
  },
  {
    name: 'Bank Mandiri',
    slug: 'mandiri',
    type: 'bank',
    provider: 'mandiri',
    balance: 6250000,
    color: '#003D79',
    icon: 'landmark',
    includeInTotal: true,
    sortOrder: 2,
  },
  {
    name: 'Bank Jago',
    slug: 'jago',
    type: 'bank',
    provider: 'jago',
    balance: 3400000,
    color: '#F59E0B',
    icon: 'sparkles',
    includeInTotal: true,
    sortOrder: 3,
  },
  {
    name: 'SeaBank',
    slug: 'seabank',
    type: 'bank',
    provider: 'seabank',
    balance: 4800000,
    color: '#FF6B00',
    icon: 'landmark',
    includeInTotal: true,
    sortOrder: 4,
  },
  {
    name: 'GoPay',
    slug: 'gopay',
    type: 'ewallet',
    provider: 'gopay',
    balance: 685000,
    color: '#00AED6',
    icon: 'smartphone',
    includeInTotal: true,
    sortOrder: 5,
  },
  {
    name: 'OVO',
    slug: 'ovo',
    type: 'ewallet',
    provider: 'ovo',
    balance: 320000,
    color: '#4C3494',
    icon: 'smartphone',
    includeInTotal: true,
    sortOrder: 6,
  },
  {
    name: 'DANA',
    slug: 'dana',
    type: 'ewallet',
    provider: 'dana',
    balance: 450000,
    color: '#118EEA',
    icon: 'smartphone',
    includeInTotal: true,
    sortOrder: 7,
  },
  {
    name: 'ShopeePay',
    slug: 'shopeepay',
    type: 'ewallet',
    provider: 'shopeepay',
    balance: 275000,
    color: '#EE4D2D',
    icon: 'shopping-bag',
    includeInTotal: true,
    sortOrder: 8,
  },
  {
    name: 'LinkAja',
    slug: 'linkaja',
    type: 'ewallet',
    provider: 'linkaja',
    balance: 120000,
    color: '#E1251B',
    icon: 'smartphone',
    includeInTotal: true,
    sortOrder: 9,
  },
  {
    name: 'Dompet Tunai',
    slug: 'tunai',
    type: 'cash',
    provider: 'cash',
    balance: 450000,
    color: '#10B981',
    icon: 'banknote',
    includeInTotal: true,
    sortOrder: 10,
  },
  {
    name: 'Reksadana / Tabungan',
    slug: 'reksadana',
    type: 'investment',
    provider: 'investment',
    balance: 22500000,
    color: '#059669',
    icon: 'trending-up',
    includeInTotal: true,
    sortOrder: 11,
  },
];

const DEFAULT_CATEGORIES = [
  {
    name: 'Makan & Minum',
    slug: 'makan-minum',
    type: 'expense',
    icon: 'utensils',
    color: '#F97316',
    keywords: ['gofood', 'grabfood', 'shopeefood', 'warteg', 'restoran', 'makan', 'ayam', 'nasi', 'kopi', 'kenangan', 'starbucks', 'fore', 'tuku', 'janji jiwa', 'kafe', 'bakery', 'mixue'],
  },
  {
    name: 'Transportasi & KRL',
    slug: 'transportasi',
    type: 'expense',
    icon: 'train',
    color: '#3B82F6',
    keywords: ['goride', 'gocar', 'grab', 'maxim', 'krl', 'commuter', 'mrt', 'lrt', 'transjakarta', 'kai', 'bensin', 'pertamina', 'shell', 'parkir', 'tol'],
  },
  {
    name: 'Belanja & Kebutuhan',
    slug: 'belanja',
    type: 'expense',
    icon: 'shopping-cart',
    color: '#EC4899',
    keywords: ['indomaret', 'alfamart', 'alfamidi', 'superindo', 'tokopedia', 'shopee', 'lazada', 'blibli', 'uniqlo', 'miniso', 'guardian', 'watson'],
  },
  {
    name: 'Tagihan & Utilitas',
    slug: 'tagihan',
    type: 'expense',
    icon: 'receipt',
    color: '#EF4444',
    keywords: ['pln', 'listrik', 'token', 'pdam', 'air', 'biznet', 'indihome', 'telkomsel', 'xl', 'indosat', 'pulsa', 'paket data', 'bpjs', 'kos', 'sewa'],
  },
  {
    name: 'Hiburan & Langganan',
    slug: 'hiburan',
    type: 'expense',
    icon: 'clapperboard',
    color: '#8B5CF6',
    keywords: ['netflix', 'spotify', 'youtube', 'apple', 'icloud', 'xxi', 'cgv', 'bioskop', 'steam', 'playstation', 'game'],
  },
  {
    name: 'Kesehatan',
    slug: 'kesehatan',
    type: 'expense',
    icon: 'heart-pulse',
    color: '#14B8A6',
    keywords: ['halodoc', 'apotek', 'kimia farma', 'klinik', 'rumah sakit', 'dokter', 'obat', 'gym', 'fitness'],
  },
  {
    name: 'Biaya Admin & Lainnya',
    slug: 'lainnya-keluar',
    type: 'expense',
    icon: 'circle-ellipsis',
    color: '#64748B',
    keywords: ['admin', 'biaya', 'materai', 'pajak', 'donasi', 'zakat', 'qris'],
  },
  {
    name: 'Gaji & Bonus',
    slug: 'gaji',
    type: 'income',
    icon: 'briefcase',
    color: '#10B981',
    keywords: ['gaji', 'salary', 'payroll', 'bonus', 'thr'],
  },
  {
    name: 'Freelance & Bisnis',
    slug: 'freelance',
    type: 'income',
    icon: 'laptop',
    color: '#06B6D4',
    keywords: ['freelance', 'project', 'invoice', 'konsultasi', 'jual'],
  },
  {
    name: 'Investasi & Bunga',
    slug: 'investasi-hasil',
    type: 'income',
    icon: 'trending-up',
    color: '#22C55E',
    keywords: ['bunga', 'dividen', 'kupon', 'reksadana', 'seabank', 'jago'],
  },
  {
    name: 'Cashback & Refund',
    slug: 'cashback',
    type: 'income',
    icon: 'sparkles',
    color: '#A855F7',
    keywords: ['cashback', 'refund', 'reimburse', 'kembalian', 'reward'],
  },
];

async function main() {
  // 1. Seed AppSettings
  const existingSettings = await prisma.appSettings.findUnique({ where: { id: 'default' } });
  if (!existingSettings) {
    const apiKey = `mk_live_${crypto.randomBytes(18).toString('hex')}`;
    await prisma.appSettings.create({
      data: {
        id: 'default',
        webhookApiKey: apiKey,
        defaultCurrency: 'IDR',
        timezone: 'Asia/Jakarta',
      },
    });
  }

  // 2. Seed Wallets
  for (const w of DEFAULT_WALLETS) {
    await prisma.wallet.upsert({
      where: { slug: w.slug },
      update: {},
      create: w,
    });
  }

  // 3. Seed Categories
  for (const c of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        name: c.name,
        slug: c.slug,
        type: c.type,
        icon: c.icon,
        color: c.color,
        keywords: JSON.stringify(c.keywords),
        isSystem: true,
      },
    });
  }

  // 4. Seed initial sample transactions, budgets & recurring bills ONLY if empty
  const txCount = await prisma.transaction.count();
  if (txCount === 0) {
    const wallets = await prisma.wallet.findMany();
    const categories = await prisma.category.findMany();
    const bySlugW = Object.fromEntries(wallets.map((w) => [w.slug, w]));
    const bySlugC = Object.fromEntries(categories.map((c) => [c.slug, c]));

    const now = new Date();
    const year = now.getUTCFullYear();
    const monthNum = now.getUTCMonth() + 1;
    const currentMonth = `${year}-${String(monthNum).padStart(2, '0')}`;
    const hoursAgo = (h) => new Date(now.getTime() - h * 3600 * 1000);
    const daysAgo = (d, hour = 12) => {
      const dt = new Date(now.getTime() - d * 24 * 3600 * 1000);
      dt.setUTCHours(hour - 7, 15, 0, 0);
      return dt;
    };

    const sampleTxs = [
      {
        type: 'income',
        amount: 14500000,
        walletId: bySlugW['bca'].id,
        categoryId: bySlugC['gaji'].id,
        merchant: 'PT Teknologi Nusantara',
        note: 'Gaji Bulanan',
        tags: JSON.stringify(['gaji', 'rutin']),
        occurredAt: daysAgo(14, 9),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'transfer',
        amount: 1000000,
        adminFee: 0,
        walletId: bySlugW['bca'].id,
        toWalletId: bySlugW['gopay'].id,
        merchant: 'Top Up GoPay',
        note: 'Top up saldo harian dari BCA',
        tags: JSON.stringify(['topup']),
        occurredAt: daysAgo(10, 10),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 1250000,
        walletId: bySlugW['bca'].id,
        categoryId: bySlugC['tagihan'].id,
        merchant: 'PLN & Biznet Home',
        note: 'Listrik token & internet bulanan',
        tags: JSON.stringify(['tagihan', 'rumah']),
        occurredAt: daysAgo(8, 14),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 345000,
        walletId: bySlugW['mandiri'].id,
        categoryId: bySlugC['belanja'].id,
        merchant: 'Superindo',
        note: 'Belanja mingguan dapur',
        tags: JSON.stringify(['groceries']),
        occurredAt: daysAgo(5, 18),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 189000,
        walletId: bySlugW['jago'].id,
        categoryId: bySlugC['hiburan'].id,
        merchant: 'Netflix & Spotify',
        note: 'Langganan bulanan',
        tags: JSON.stringify(['subscription']),
        occurredAt: daysAgo(3, 11),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 42000,
        walletId: bySlugW['gopay'].id,
        categoryId: bySlugC['transportasi'].id,
        merchant: 'GoRide & KRL Commuter',
        note: 'Pulang kantor',
        tags: JSON.stringify(['komuter']),
        occurredAt: daysAgo(1, 18),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 68500,
        walletId: bySlugW['shopeepay'].id,
        categoryId: bySlugC['makan-minum'].id,
        merchant: 'Ayam Bakar Mas Mono',
        note: 'Makan malam',
        tags: JSON.stringify(['makan']),
        occurredAt: daysAgo(1, 20),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
      {
        type: 'expense',
        amount: 28500,
        walletId: bySlugW['gopay'].id,
        categoryId: bySlugC['makan-minum'].id,
        merchant: 'Kopi Kenangan',
        note: 'Auto-captured via iOS Shortcuts',
        tags: JSON.stringify(['kopi', 'auto']),
        occurredAt: hoursAgo(2),
        isAutoCaptured: true,
        reviewStatus: 'pending',
        source: 'webhook',
      },
      {
        type: 'expense',
        amount: 54000,
        walletId: bySlugW['dana'].id,
        categoryId: bySlugC['belanja'].id,
        merchant: 'Indomaret Point',
        note: 'Snack & air mineral',
        tags: JSON.stringify(['minimarket']),
        occurredAt: hoursAgo(5),
        isAutoCaptured: false,
        reviewStatus: 'approved',
        source: 'manual',
      },
    ];

    await prisma.transaction.createMany({ data: sampleTxs });

    // Seed sample budgets for current month
    const sampleBudgets = [
      { categoryId: bySlugC['makan-minum'].id, month: currentMonth, limitAmount: 2200000, alertThreshold: 75 },
      { categoryId: bySlugC['transportasi'].id, month: currentMonth, limitAmount: 850000, alertThreshold: 75 },
      { categoryId: bySlugC['belanja'].id, month: currentMonth, limitAmount: 1500000, alertThreshold: 75 },
      { categoryId: bySlugC['tagihan'].id, month: currentMonth, limitAmount: 1500000, alertThreshold: 75 },
      { categoryId: bySlugC['hiburan'].id, month: currentMonth, limitAmount: 450000, alertThreshold: 75 },
    ];
    await prisma.budget.createMany({ data: sampleBudgets });
  }

  console.log('Seeded MoniKu SQLite database successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
