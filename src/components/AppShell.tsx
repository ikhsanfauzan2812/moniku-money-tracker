'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LayoutDashboard,
  Moon,
  PieChart,
  Plus,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { formatMonthLabel } from '@/lib/format';
import { useFinance } from './FinanceProvider';
import { PwaManager } from './PwaManager';
import { QuickAddDrawer } from './QuickAddDrawer';

const DESKTOP_NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { href: '/budgets', label: 'Anggaran', icon: PieChart },
  { href: '/wallets', label: 'Dompet', icon: Wallet },
  { href: '/settings', label: 'Pengaturan', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    privacyMode,
    togglePrivacyMode,
    activeMonth,
    stepMonth,
    pendingTransactions,
    openQuickAdd,
  } = useFinance();

  const pendingCount = pendingTransactions.length;

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white/95 px-4 py-5 backdrop-blur-md lg:flex dark:border-slate-800/80 dark:bg-slate-900/95">
        <div className="flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/25">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                MoniKu
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Personal Finance PWA
              </div>
            </div>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => openQuickAdd()}
          className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-600 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Catat Transaksi
        </button>

        <nav className="mt-6 flex-1 space-y-1">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === '/transactions' && pendingCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={togglePrivacyMode}
            className="flex min-h-[42px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {privacyMode ? <EyeOff className="h-4 w-4 text-amber-500" /> : <Eye className="h-4 w-4 text-emerald-500" />}
              Mode Privasi
            </span>
            <span className="text-[11px] text-slate-400">{privacyMode ? 'Aktif' : 'Nonaktif'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-[42px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="h-4 w-4 text-indigo-400" /> : <Sun className="h-4 w-4 text-amber-500" />}
              Tampilan
            </span>
            <span className="text-[11px] text-slate-400">{theme === 'dark' ? 'Gelap' : 'Terang'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pl-64">
        {/* Top Sticky Header (iPhone 11 Safe-Area Top + Desktop Top Bar) */}
        <header className="pt-safe sticky top-0 z-20 border-b border-slate-200/80 bg-[var(--bg-app)]/90 backdrop-blur-md dark:border-slate-800/80">
          <PwaManager />
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-sm">
                <Wallet className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                MoniKu
              </span>
            </div>

            {/* Month Switcher */}
            <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[116px] text-center text-xs font-bold text-slate-800 sm:min-w-[132px] sm:text-sm dark:text-slate-100">
                {formatMonthLabel(activeMonth)}
              </span>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Right Utility Pills */}
            <div className="flex items-center gap-1.5">
              {pendingCount > 0 && (
                <Link
                  href="/transactions?reviewStatus=pending"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-600 transition hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pending Review</span>
                  <span>{pendingCount}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={togglePrivacyMode}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                aria-label="Toggle privasi saldo"
              >
                {privacyMode ? <EyeOff className="h-4 w-4 text-amber-500" /> : <Eye className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                aria-label="Ganti tema"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="pb-mobile-nav mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile / iPhone 11 Bottom Navigation Bar (env safe-area-inset-bottom compliant) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg lg:hidden dark:border-slate-800/90 dark:bg-slate-900/95">
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 pt-1.5 pb-1">
          <MobileNavItem
            href="/"
            label="Beranda"
            active={pathname === '/'}
            icon={<LayoutDashboard className="h-5 w-5" />}
          />
          <MobileNavItem
            href="/transactions"
            label="Transaksi"
            active={pathname === '/transactions'}
            badge={pendingCount}
            icon={<ArrowLeftRight className="h-5 w-5" />}
          />

          {/* Center Prominent Quick-Add FAB */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => openQuickAdd()}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/35 ring-4 ring-[var(--bg-app)] transition active:scale-95"
              aria-label="Catat transaksi cepat"
            >
              <Plus className="h-7 w-7 stroke-[2.5]" />
            </button>
          </div>

          <MobileNavItem
            href="/budgets"
            label="Anggaran"
            active={pathname === '/budgets'}
            icon={<PieChart className="h-5 w-5" />}
          />
          <MobileNavItem
            href="/wallets"
            label="Dompet"
            active={pathname === '/wallets' || pathname === '/settings'}
            icon={<Wallet className="h-5 w-5" />}
          />
        </div>
      </nav>

      <QuickAddDrawer />
    </div>
  );
}

function MobileNavItem({
  href,
  label,
  active,
  badge,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  badge?: number;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition ${
        active
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
      }`}
    >
      <div className="relative">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </div>
      <span>{label}</span>
    </Link>
  );
}
