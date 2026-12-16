import type { Category, Wallet } from '@prisma/client';

export interface ParsedWebhookTransaction {
  amount: number | null;
  type: 'expense' | 'income' | 'transfer';
  walletId: string | null;
  walletName: string | null;
  toWalletId: string | null;
  categoryId: string | null;
  categoryName: string | null;
  merchant: string | null;
  note: string | null;
  occurredAt: Date;
  confidence: 'high' | 'medium' | 'low';
  extractedText: string;
}

const WALLET_MATCH_RULES: Array<{ slug: string; patterns: RegExp[] }> = [
  { slug: 'gopay', patterns: [/\bgopay\b/i, /\bgo-pay\b/i, /\bgojek\b/i] },
  { slug: 'ovo', patterns: [/\bovo\b/i] },
  { slug: 'dana', patterns: [/\bdana\b/i] },
  { slug: 'shopeepay', patterns: [/\bshopeepay\b/i, /\bshopee pay\b/i, /\bspay\b/i] },
  { slug: 'linkaja', patterns: [/\blinkaja\b/i] },
  { slug: 'bca', patterns: [/\bbca\b/i, /\bmybca\b/i, /\bm-bca\b/i, /\bbca mobile\b/i] },
  { slug: 'mandiri', patterns: [/\bmandiri\b/i, /\blivin\b/i] },
  { slug: 'bni', patterns: [/\bbni\b/i, /\bwondr\b/i] },
  { slug: 'bri', patterns: [/\bbri\b/i, /\bbrimo\b/i] },
  { slug: 'jago', patterns: [/\bjago\b/i, /\bbank jago\b/i] },
  { slug: 'seabank', patterns: [/\bseabank\b/i] },
  { slug: 'tunai', patterns: [/\btunai\b/i, /\bcash\b/i] },
];

const INCOME_KEYWORDS = [
  /\bditerima\b/i,
  /\bmasuk\b/i,
  /\btransfer masuk\b/i,
  /\bkredit\b/i,
  /\bcredit\b/i,
  /\bcashback\b/i,
  /\brefund\b/i,
  /\bgaji\b/i,
  /\bsalary\b/i,
  /\bterima dana\b/i,
  /\btop\s?up berhasil\b/i,
];

const EXPENSE_KEYWORDS = [
  /\bpembayaran\b/i,
  /\bbayar\b/i,
  /\bpembelian\b/i,
  /\bdebit\b/i,
  /\bkeluar\b/i,
  /\bberhasil di\b/i,
  /\btransaksi\b/i,
  /\btransfer ke\b/i,
  /\btagihan\b/i,
  /\bqris\b/i,
  /\btarik tunai\b/i,
];

/**
 * Parse IDR amount from Indonesian notification text, e.g.:
 * - "Rp 28.500", "Rp28.500", "IDR 150,000", "Rp 1.250.000,00", "Nominal: Rp 50.000"
 */
export function extractIDRAmount(text: string): number | null {
  const currencyRegex = /(?:Rp\.?|IDR)\s*([\d.,]+)/gi;
  const matches = [...text.matchAll(currencyRegex)];

  for (const match of matches) {
    const rawNum = match[1];
    const parsed = normalizeIDRNumber(rawNum);
    if (parsed && parsed > 0) {
      return parsed;
    }
  }

  // Fallback: look for "Nominal 50.000" or "Sebesar 150000"
  const labeledRegex = /(?:nominal|sebesar|jumlah|total|amount)\s*[:=]?\s*([\d.,]{3,})/i;
  const labeledMatch = text.match(labeledRegex);
  if (labeledMatch) {
    const parsed = normalizeIDRNumber(labeledMatch[1]);
    if (parsed && parsed > 0) return parsed;
  }

  return null;
}

function normalizeIDRNumber(raw: string): number | null {
  let cleaned = raw.trim().replace(/[.,]+$/, '');
  // Strip trailing decimal ",00" or ".00"
  cleaned = cleaned.replace(/[.,]00$/, '');
  const digits = cleaned.replace(/[^\d]/g, '');
  if (!digits) return null;
  const num = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

function extractMerchant(text: string): string | null {
  const patterns = [
    /\bdi\s+([A-Z0-9][A-Za-z0-9\s&.'\-/]{2,40}?)(?:\s+(?:berhasil|sebesar|senilai|pada|tgl|rp|idr|\d{2}\/|\d{2}-)|[.,\n]|$)/i,
    /\b(?:merchant|to|ke)\s*[:\-]?\s*([A-Z0-9][A-Za-z0-9\s&.'\-/]{2,40}?)(?:\s+(?:berhasil|sebesar|senilai|pada|rp|idr)|[.,\n]|$)/i,
    /\bqris\s+([A-Z0-9][A-Za-z0-9\s&.'\-/]{2,40}?)(?:\s+(?:berhasil|sebesar|rp|idr)|[.,\n]|$)/i,
  ];

  for (const regex of patterns) {
    const m = text.match(regex);
    if (m?.[1]) {
      const candidate = m[1].trim().replace(/\s+/g, ' ');
      if (candidate.length >= 2 && !/^(rp|idr|rekening|akun)$/i.test(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

export function parseWebhookPayload(
  payload: Record<string, unknown>,
  wallets: Wallet[],
  categories: Category[]
): ParsedWebhookTransaction {
  const rawText = [
    typeof payload.text === 'string' ? payload.text : '',
    typeof payload.message === 'string' ? payload.message : '',
    typeof payload.body === 'string' ? payload.body : '',
    typeof payload.title === 'string' ? payload.title : '',
    typeof payload.note === 'string' ? payload.note : '',
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  // 1. Amount (structured first, then regex text extraction)
  let amount: number | null = null;
  if (typeof payload.amount === 'number' && Number.isFinite(payload.amount) && payload.amount > 0) {
    amount = Math.round(payload.amount);
  } else if (typeof payload.amount === 'string') {
    amount = normalizeIDRNumber(payload.amount) ?? extractIDRAmount(payload.amount);
  }
  if (!amount && rawText) {
    amount = extractIDRAmount(rawText);
  }

  // 2. Transaction Type
  let type: 'expense' | 'income' | 'transfer' = 'expense';
  if (
    payload.type === 'expense' ||
    payload.type === 'income' ||
    payload.type === 'transfer'
  ) {
    type = payload.type;
  } else if (rawText) {
    const isIncome = INCOME_KEYWORDS.some((re) => re.test(rawText));
    const isExpense = EXPENSE_KEYWORDS.some((re) => re.test(rawText));
    if (isIncome && !isExpense) {
      type = 'income';
    } else if (isIncome && /\b(masuk|diterima|cashback|refund|gaji)\b/i.test(rawText)) {
      type = 'income';
    } else {
      type = 'expense';
    }
  }

  // 3. Wallet Match (explicit payload.wallet -> text match -> fallback first active wallet)
  const searchCorpus = `${typeof payload.wallet === 'string' ? payload.wallet : ''} ${typeof payload.source === 'string' ? payload.source : ''} ${rawText}`;
  let matchedWallet: Wallet | undefined;

  if (typeof payload.wallet === 'string' && payload.wallet.trim()) {
    const q = payload.wallet.trim().toLowerCase();
    matchedWallet = wallets.find(
      (w) =>
        !w.isArchived &&
        (w.slug.toLowerCase() === q ||
          w.name.toLowerCase().includes(q) ||
          w.provider.toLowerCase() === q)
    );
  }

  if (!matchedWallet) {
    for (const rule of WALLET_MATCH_RULES) {
      if (rule.patterns.some((p) => p.test(searchCorpus))) {
        matchedWallet = wallets.find((w) => !w.isArchived && (w.slug === rule.slug || w.provider === rule.slug));
        if (matchedWallet) break;
      }
    }
  }

  if (!matchedWallet) {
    matchedWallet = wallets.find((w) => !w.isArchived);
  }

  // 4. Merchant extraction
  const merchant =
    (typeof payload.merchant === 'string' && payload.merchant.trim()) ||
    (rawText ? extractMerchant(rawText) : null);

  // 5. Category Match
  const categoryCorpus = `${typeof payload.category === 'string' ? payload.category : ''} ${merchant ?? ''} ${rawText}`.toLowerCase();
  const eligibleCategories = categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense'));
  let matchedCategory: Category | undefined;

  if (typeof payload.category === 'string' && payload.category.trim()) {
    const q = payload.category.trim().toLowerCase();
    matchedCategory = eligibleCategories.find(
      (c) => c.slug.toLowerCase() === q || c.name.toLowerCase().includes(q)
    );
  }

  if (!matchedCategory) {
    for (const cat of eligibleCategories) {
      let kws: string[] = [];
      try {
        kws = JSON.parse(cat.keywords) as string[];
      } catch {
        kws = [];
      }
      if (kws.some((kw) => kw && categoryCorpus.includes(kw.toLowerCase()))) {
        matchedCategory = cat;
        break;
      }
    }
  }

  if (!matchedCategory && type !== 'transfer') {
    matchedCategory =
      eligibleCategories.find((c) => c.slug.includes('lainnya') || c.slug.includes('cashback')) ??
      eligibleCategories[0];
  }

  // 6. Timestamp
  let occurredAt = new Date();
  if (typeof payload.occurredAt === 'string') {
    const parsedDate = new Date(payload.occurredAt);
    if (!Number.isNaN(parsedDate.getTime())) {
      occurredAt = parsedDate;
    }
  }

  // 7. Confidence heuristic
  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (amount && matchedWallet && merchant) {
    confidence = 'high';
  } else if (amount && matchedWallet) {
    confidence = 'medium';
  }

  return {
    amount,
    type,
    walletId: matchedWallet?.id ?? null,
    walletName: matchedWallet?.name ?? null,
    toWalletId: null,
    categoryId: type === 'transfer' ? null : (matchedCategory?.id ?? null),
    categoryName: type === 'transfer' ? null : (matchedCategory?.name ?? null),
    merchant,
    note:
      (typeof payload.note === 'string' && payload.note.trim()) ||
      (rawText ? rawText.slice(0, 240) : null),
    occurredAt,
    confidence,
    extractedText: rawText || JSON.stringify(payload),
  };
}
