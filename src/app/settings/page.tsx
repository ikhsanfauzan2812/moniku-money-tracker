'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  RefreshCw,
  Send,
  Smartphone,
  Sun,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useFinance } from '@/components/FinanceProvider';
import { formatIDR, formatTimeWIB } from '@/lib/format';

interface WebhookLogItem {
  id: string;
  source: string;
  extractedText: string | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
  transaction: {
    id: string;
    type: string;
    amount: number;
    merchant: string | null;
    reviewStatus: string;
  } | null;
}

const SAMPLE_NOTIFICATIONS = [
  {
    label: 'GoPay — Kopi Kenangan',
    source: 'ios-shortcut-gopay',
    text: 'Pembayaran GoPay Rp 28.500 di KOPI KENANGAN berhasil pada 16/12/2026 09:15',
  },
  {
    label: 'BCA — Indomaret QRIS',
    source: 'ios-shortcut-bca',
    text: 'Transaksi QRIS BCA Rp 64.000 di INDOMARET KEMANG berhasil',
  },
  {
    label: 'Mandiri — Gaji / Masuk',
    source: 'ios-shortcut-mandiri',
    text: 'Transfer masuk ke rekening Mandiri sebesar Rp 2.500.000 diterima dari PT NUSANTARA',
  },
  {
    label: 'ShopeePay — GoRide',
    source: 'ios-shortcut-spay',
    text: 'Pembayaran ShopeePay Rp 19.000 di GORIDE berhasil',
  },
];

export default function SettingsPage() {
  const { theme, toggleTheme, privacyMode, togglePrivacyMode, refreshAll } = useFinance();

  const [apiKey, setApiKey] = useState<string>('');
  const [revealKey, setRevealKey] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [rotating, setRotating] = useState<boolean>(false);

  const [origin, setOrigin] = useState<string>('https://your-moniku-domain.com');
  const [testText, setTestText] = useState<string>(SAMPLE_NOTIFICATIONS[0].text);
  const [testSource, setTestSource] = useState<string>(SAMPLE_NOTIFICATIONS[0].source);
  const [testing, setTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    status: number;
    message: string;
    parsed?: {
      confidence: string;
      matchedWallet: string | null;
      matchedCategory: string | null;
      amount: number | null;
      type: string;
      merchant: string | null;
    };
  } | null>(null);

  const [logs, setLogs] = useState<WebhookLogItem[]>([]);

  const loadSettingsAndLogs = useCallback(async () => {
    const [sRes, lRes] = await Promise.all([
      fetch('/api/settings', { cache: 'no-store' }),
      fetch('/api/webhook/logs?limit=15', { cache: 'no-store' }),
    ]);
    if (sRes.ok) {
      const sJson = (await sRes.json()) as { settings: { webhookApiKey: string } };
      setApiKey(sJson.settings.webhookApiKey);
    }
    if (lRes.ok) {
      const lJson = (await lRes.json()) as { logs: WebhookLogItem[] };
      setLogs(lJson.logs);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
    void loadSettingsAndLogs();
  }, [loadSettingsAndLogs]);

  const handleCopyKey = async () => {
    if (!apiKey) return;
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRotateKey = async () => {
    setRotating(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotateApiKey: true }),
      });
      if (res.ok) {
        const json = (await res.json()) as { settings: { webhookApiKey: string } };
        setApiKey(json.settings.webhookApiKey);
        setRevealKey(true);
      }
    } finally {
      setRotating(false);
    }
  };

  const handleRunWebhookTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !testText.trim()) return;
    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/webhook/transaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          text: testText,
          source: testSource || 'settings-tester',
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        parsed?: {
          confidence: string;
          matchedWallet: string | null;
          matchedCategory: string | null;
          amount: number | null;
          type: string;
          merchant: string | null;
        };
      };

      setTestResult({
        ok: res.ok,
        status: res.status,
        message: res.ok
          ? 'Berhasil dicatat sebagai Pending Review!'
          : data.error || 'Gagal memproses payload',
        parsed: data.parsed,
      });

      await Promise.all([loadSettingsAndLogs(), refreshAll()]);
    } catch {
      setTestResult({
        ok: false,
        status: 0,
        message: 'Gagal menghubungi endpoint webhook',
      });
    } finally {
      setTesting(false);
    }
  };

  const maskedKey = apiKey
    ? `${apiKey.slice(0, 10)}${'•'.repeat(16)}${apiKey.slice(-4)}`
    : 'Memuat...';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
          Pengaturan & Integrasi iOS Shortcuts
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Preferensi PWA, backup data, API Key webhook pribadi, dan simulator auto-capture
        </p>
      </div>

      {/* Row 1: Appearance/Privacy & Backup */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Tampilan & Privasi
          </h2>
          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-slate-200 px-4 text-sm font-semibold transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2.5">
                {theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-indigo-400" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" />
                )}
                Tema Aplikasi
              </span>
              <span className="text-xs text-slate-500">
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={togglePrivacyMode}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-slate-200 px-4 text-sm font-semibold transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2.5">
                {privacyMode ? (
                  <EyeOff className="h-4 w-4 text-amber-500" />
                ) : (
                  <Eye className="h-4 w-4 text-emerald-500" />
                )}
                Sembunyikan Saldo (Privacy Mode)
              </span>
              <span className="text-xs text-slate-500">
                {privacyMode ? 'Aktif' : 'Nonaktif'}
              </span>
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Backup & Portabilitas Data
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ekspor seluruh transaksi Anda dalam format CSV (Excel-ready UTF-8) atau JSON.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/api/export?format=csv"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-emerald-500 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
            >
              <Download className="h-4 w-4" /> Ekspor CSV
            </a>
            <a
              href="/api/export?format=json"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-slate-200 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" /> Ekspor JSON
            </a>
          </div>
          <p className="mt-4 text-[11px] text-slate-400">
            Tip iPhone 11: Di Safari, ketuk tombol <strong>Share</strong> →{' '}
            <strong>Add to Home Screen</strong> untuk pengalaman aplikasi native layar penuh.
          </p>
        </div>
      </div>

      {/* Row 2: Webhook API Key + iOS Shortcuts Setup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Webhook Bearer API Key
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Digunakan oleh iOS Shortcuts untuk mengirim notifikasi transaksi ke{' '}
                <code>/api/webhook/transaction</code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-slate-800 dark:text-emerald-300">
              {revealKey ? apiKey : maskedKey}
            </code>
            <button
              type="button"
              onClick={() => setRevealKey((v) => !v)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              title={revealKey ? 'Sembunyikan' : 'Tampilkan'}
            >
              {revealKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleCopyKey}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-2xs hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200"
              title="Salin API Key"
            >
              {copiedKey ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              Rotasi key akan langsung menonaktifkan key lama.
            </span>
            <button
              type="button"
              disabled={rotating}
              onClick={handleRotateKey}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rotating ? 'animate-spin' : ''}`} />
              Rotate Key
            </button>
          </div>

          {/* iOS Shortcuts Guide */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-2 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Smartphone className="h-4 w-4 text-emerald-500" />
              Panduan Otomasi iOS Shortcuts (iPhone 11)
            </div>
            <ol className="list-decimal space-y-1.5 pl-4 text-slate-600 dark:text-slate-300">
              <li>
                Buka aplikasi <strong>Shortcuts</strong> → tab <strong>Automation</strong> →{' '}
                <strong>+</strong> (Transaction / Email / Message trigger dari GoPay/BCA/Mandiri).
              </li>
              <li>
                Tambahkan aksi <strong>Get Contents of URL</strong>:
                <div className="mt-1 rounded-xl bg-slate-900 p-2.5 font-mono text-[11px] text-slate-200">
                  <div>POST {origin}/api/webhook/transaction</div>
                  <div className="text-emerald-400">
                    Authorization: Bearer {revealKey ? apiKey : '<API_KEY_ANDA>'}
                  </div>
                  <div className="text-sky-300">
                    {`{"text": "<Notification Text>", "source": "ios-shortcut"}`}
                  </div>
                </div>
              </li>
              <li>
                Transaksi otomatis muncul di <strong>Pending Review</strong> dengan dompet & kategori terdeteksi.
              </li>
            </ol>
          </div>
        </div>

        {/* Live Webhook Tester */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Terminal className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Simulator Webhook Live
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uji parser regex IDR & routing dompet secara langsung
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_NOTIFICATIONS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setTestText(s.text);
                  setTestSource(s.source);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {s.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleRunWebhookTest} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Teks Notifikasi Bank / E-Wallet
              </label>
              <textarea
                rows={3}
                value={testText}
                onChange={(e) => setTestText(e.target.value)}
                placeholder="Tempel teks notifikasi BCA, GoPay, Mandiri, OVO, atau DANA..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={testSource}
                onChange={(e) => setTestSource(e.target.value)}
                placeholder="ios-shortcut"
                className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={testing || !apiKey}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {testing ? 'Mengirim...' : 'Kirim Tes'}
              </button>
            </div>
          </form>

          {testResult && (
            <div
              className={`rounded-2xl border p-3.5 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500" />
                )}
                HTTP {testResult.status} — {testResult.message}
              </div>
              {testResult.parsed && (
                <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-black/5 p-2.5 text-[11px] dark:bg-black/25">
                  <div>
                    Nominal:{' '}
                    <strong>
                      {testResult.parsed.amount
                        ? formatIDR(testResult.parsed.amount)
                        : '—'}
                    </strong>
                  </div>
                  <div>
                    Tipe: <strong className="uppercase">{testResult.parsed.type}</strong>
                  </div>
                  <div>
                    Dompet: <strong>{testResult.parsed.matchedWallet ?? '—'}</strong>
                  </div>
                  <div>
                    Kategori: <strong>{testResult.parsed.matchedCategory ?? '—'}</strong>
                  </div>
                  <div>
                    Merchant: <strong>{testResult.parsed.merchant ?? '—'}</strong>
                  </div>
                  <div>
                    Confidence: <strong className="uppercase">{testResult.parsed.confidence}</strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Recent Webhook Logs */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Log Ingesti Webhook Terbaru
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Riwayat payload mentah dan status parsing dari iOS Shortcuts / tester
            </p>
          </div>
          <button
            type="button"
            onClick={loadSettingsAndLogs}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Muat Ulang
          </button>
        </div>

        {logs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-800">
            Belum ada webhook yang tercatat. Coba kirim tes di atas!
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        log.status === 'success'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {log.status}
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {log.source}
                    </span>
                    <span className="text-slate-400">{formatTimeWIB(log.createdAt)} WIB</span>
                  </div>
                  <p className="mt-1 truncate text-slate-600 dark:text-slate-300">
                    {log.extractedText || log.errorMessage || '—'}
                  </p>
                </div>

                {log.transaction && (
                  <div className="shrink-0 text-right">
                    <div className="tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatIDR(log.transaction.amount)}
                    </div>
                    <div className="text-[10px] uppercase text-slate-400">
                      {log.transaction.reviewStatus}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
