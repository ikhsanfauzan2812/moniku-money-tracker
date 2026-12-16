'use client';

import {
  ArrowLeftRight,
  Banknote,
  Briefcase,
  CircleEllipsis,
  Clapperboard,
  CreditCard,
  HeartPulse,
  Landmark,
  Laptop,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Train,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  train: Train,
  'shopping-cart': ShoppingCart,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  clapperboard: Clapperboard,
  'heart-pulse': HeartPulse,
  'circle-ellipsis': CircleEllipsis,
  briefcase: Briefcase,
  laptop: Laptop,
  'trending-up': TrendingUp,
  sparkles: Sparkles,
  landmark: Landmark,
  smartphone: Smartphone,
  banknote: Banknote,
  wallet: Wallet,
  'credit-card': CreditCard,
  transfer: ArrowLeftRight,
  tag: Tag,
};

export function DynamicIcon({
  name,
  className = 'h-4 w-4',
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Tag;
  return <Icon className={className} />;
}

export function getWalletShortBadge(provider: string, name: string): string {
  const map: Record<string, string> = {
    bca: 'BCA',
    mandiri: 'MDR',
    bni: 'BNI',
    bri: 'BRI',
    jago: 'JGO',
    seabank: 'SEA',
    gopay: 'GPY',
    ovo: 'OVO',
    dana: 'DNA',
    shopeepay: 'SPY',
    linkaja: 'LNK',
    cash: 'CASH',
    investment: 'INV',
  };
  return map[provider.toLowerCase()] || name.slice(0, 3).toUpperCase();
}

export function getWalletTypeLabel(type: string): string {
  const map: Record<string, string> = {
    bank: 'Bank',
    ewallet: 'E-Wallet',
    cash: 'Tunai',
    investment: 'Investasi',
  };
  return map[type] || type;
}
