'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import Chat from '../../../components/Chat';

const api = async (path, method = 'GET', body) => {
  const r = await fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-init-data': window.Telegram?.WebApp?.initData || '',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Xato');
  return j;
};

const TABS = [
  ['awaiting_payment', "To'lov kutilmoqda"], ['paid', "To'langan"], ['delivered', 'Yetkazilgan'],
  ['disputed', 'Nizo'], ['confirmed', 'Tasdiqlangan'], ['released', 'Yakunlangan'],
  ['refunded', 'Qaytarilgan'], ['cancelled', 'Bekor'],
];
const box = { background: '#1c1c1e', borderRadius: 12, padding: 12, marginBottom: 10 };
const btn = { padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700, marginRight: 8, marginTop: 6 };
const fmt = (n) => Number(n).toLocaleString('ru-RU') + " so'm";
const person = (u) => (u ? `${u.first_name || ''} ${u.username ? '@' + u.username : ''} (${u.telegram_id})` : '');

export default function AdminDeals() {
  const [st, setSt] = useState('awaiting_payment');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await api('/api/admin/deals?status=' + st);
      setItems(r.items); setMsg('');
    } catch (e) { setMsg(e.message); }
  }, [st]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action, q) => {
    if (q && !confirm(q)) return;
    try { await api('/api/admin/deals', 'PATCH', { id, action }); await load(); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <div style={{ padding: 12, color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
        <Link href="/" style={{ color: '#f5a623' }}>← Bosh</Link>
        <Link href="/admin" style={{ color: '#f5a623' }}>Yangilik/Paket</Link>
        <Link href="/admin/listings" style={{ color: '#f5a623' }}>E'lonlar</Link>
        <Link href="/admin/deals" style={{ color: '#f5a623' }}>Bitimlar</Link>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {TABS.map(([k, n]) => (
          <button key={k} style={{ ...btn, margin: 0, opacity: st === k ? 1 : 0.5 }} onClick={() => setSt(k)}>{n}</button>
        ))}
      </div>
      {msg && <div style={{ ...box, color: '#ff6b6b' }}>{msg}</div>}
      {items.length === 0 && <div style={{ opacity: 0.6 }}>Bo'sh</div>}

      {items.map((d) => {
        const late = d.status === 'delivered' && d.review_deadline && new Date(d.review_deadline) < new Date();
        const payout = Number(d.amount_uzs) - Number(d.commission_uzs);
        const dispute = (d.disputes || []).find((x) => x.status === 'open') || (d.disputes || [])[0];
        return (
          <div key={d.id} style={box}>
            <div style={{ opacity: 0.7, fontSize: 12 }}>Bitim {d.id.slice(0, 8)}</div>
            <b>{d.listing?.title}</b>
            <div style={{ color: '#f5a623', fontWeight: 700, margin: '6px 0' }}>{fmt(d.amount_uzs)}</div>
            <div style={{ fontSize: 13 }}>Komissiya: {fmt(d.commission_uzs)} · Sotuvchiga: {fmt(payout)}</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>Xaridor: {person(d.buyer)}</div>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Sotuvchi: {person(d.seller)}</div>
            {d.review_deadline && (
              <div style={{ fontSize: 13, color: late ? '#ff6b6b' : '#aaa' }}>
                Muddat: {new Date(d.review_deadline).toLocaleString('ru-RU')}{late ? ' (o\'tgan)' : ''}
              </div>
            )}
            {dispute && <div style={{ fontSize: 14, color: '#ff6b6b', marginTop: 6 }}>Nizo: {dispute.reason}</div>}

            <div>
              {d.status === 'awaiting_payment' && (
                <>
                  <button style={btn} onClick={() => act(d.id, 'paid', "To'lov kelganini tasdiqlaysizmi?")}>To'landi</button>
                  <button style={{ ...btn, background: '#888' }} onClick={() => act(d.id, 'cancel', 'Bekor qilinsinmi?')}>Bekor</button>
                </>
              )}
              {['delivered', 'confirmed', 'disputed'].includes(d.status) && (
                <button style={btn} onClick={() => act(d.id, 'release', `Sotuvchiga ${fmt(payout)} to'langanini tasdiqlaysizmi?`)}>Sotuvchiga to'lash</button>
              )}
              {['paid', 'delivered', 'disputed'].includes(d.status) && (
                <button style={{ ...btn, background: '#ff6b6b' }} onClick={() => act(d.id, 'refund', `Xaridorga ${fmt(d.amount_uzs)} qaytarildimi?`)}>Qaytarish</button>
              )}
              <button style={{ ...btn, background: '#333', color: '#fff' }} onClick={() => setOpen(open === d.id ? '' : d.id)}>
                {open === d.id ? 'Chatni yopish' : 'Chat'}
              </button>
            </div>
            {open === d.id && <Chat dealId={d.id} />}
          </div>
        );
      })}
    </div>
  );
}
