'use client';
import { useEffect } from 'react';

export default function TgInit() {
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#F4F6F3');
      tg.setBackgroundColor?.('#F4F6F3');
      tg.disableVerticalSwipes?.();
    } catch {}
  }, []);
  return null;
}
