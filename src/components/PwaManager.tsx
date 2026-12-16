'use client';

import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function PwaManager() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setIsOffline(!navigator.onLine);

    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration error in restricted environments
      });
    }

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="bg-amber-500/15 px-4 py-2 text-center text-xs font-bold text-amber-700 backdrop-blur-xs dark:text-amber-300">
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5" />
        Mode Offline — Menampilkan data terakhir tersimpan
      </span>
    </div>
  );
}
