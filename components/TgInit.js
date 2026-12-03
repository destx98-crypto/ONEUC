'use client';
import { useEffect } from 'react';

export default function TgInit() {
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#06101C');
      tg.setBackgroundColor?.('#06101C');
      tg.disableVerticalSwipes?.();
    } catch {}
  }, []);
  return null;
}
