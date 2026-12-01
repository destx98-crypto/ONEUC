'use client';
import { useEffect, useState } from 'react';

export default function Home() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.initData) {
      setState({ status: 'nottg' });
      return;
    }
    tg.ready();
    tg.expand();

    fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setState({ status: 'ok', user: d.user }))
      .catch(() => setState({ status: 'error' }));
  }, []);

  const box = { padding: 24 };

  if (state.status === 'loading') return <div style={box}>Yuklanmoqda...</div>;
  if (state.status === 'nottg') return <div style={box}>Iltimos, Telegram orqali oching.</div>;
  if (state.status === 'error') return <div style={box}>Xatolik. Qayta urinib ko'ring.</div>;

  return (
    <div style={box}>
      <h1 style={{ color: '#FFC21A' }}>ONEUC</h1>
      <p>Salom, {state.user.first_name}!</p>
      <p>Kirish ishlayapti. Keyingi qadamda do'kon ekranini qo'shamiz.</p>
    </div>
  );
}
