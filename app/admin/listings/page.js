'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';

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

const TABS = [['pending', 'Kutilmoqda'], ['active', 'Faol'], ['rejected', 'Rad'], ['removed', 'Olib tashlangan']];
const box = { background: '#1c1c1e', borderRadius: 12, padding: 12, marginBottom: 10 };
const btn = { padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700, marginRight: 8, marginTop: 6 };

export default function AdminListings() {
  const [st, setSt] = useState('pending');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await api('/api/admin/listings?status=' + st);
      setItems(r.items); setMsg('');
    } catch (e) { setMsg(e.message); }
  }, [st]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn) => { try { await fn(); await load(); } catch (e) { setMsg(e.message); } };
  const act = (id, action, reason) => run(() => api('/api/admin/listings', 'PATCH', { id, action, reason }));

  return (
    <div style={{ padding: 12, color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
        <Link href="/" style={{ color: '#f5a623' }}>← Bosh</Link>
        <Link href="/admin" style={{ color: '#f5a623' }}>Yangilik/Paket</Link>
        <Link href="/admin/listings" style={{ color: '#f5a623' }}>E'lonlar</Link>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {TABS.map(([k, n]) => (
          <button key={k} style={{ ...btn, margin: 0, opacity: st === k ? 1 : 0.5 }} onClick={() => setSt(k)}>{n}</button>
        ))}
      </div>
      {msg && <div style={{ ...box, color: '#ff6b6b' }}>{msg}</div>}
      {items.length === 0 && <div style={{ opacity: 0.6 }}>Bo'sh</div>}
      {items.map((x) => (
        <div key={x.id} style={box}>
          {x.screenshots?.[0] && <img src={x.screenshots[0]} alt="" style={{ width: '100%', borderRadius: 8, marginBottom: 8 }} />}
          <div style={{ opacity: 0.7, fontSize: 12 }}>
            {x.category} · {x.seller?.first_name || ''} {x.seller?.username ? '@' + x.seller.username : ''} ({x.seller?.telegram_id})
          </div>
          <b>{x.title}</b>
          <div style={{ fontSize: 14, margin: '6px 0', opacity: 0.85 }}>{x.description}</div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>{JSON.stringify(x.details)}</div>
          <div style={{ color: '#f5a623', fontWeight: 700 }}>{Number(x.price_uzs).toLocaleString('ru-RU')} so'm</div>
          <div>
            {x.status === 'pending' && (
              <>
                <button style={btn} onClick={() => act(x.id, 'approve')}>Tasdiqlash</button>
                <button style={{ ...btn, background: '#888' }} onClick={() => act(x.id, 'reject', prompt('Sabab (ixtiyoriy)') || '')}>Rad etish</button>
              </>
            )}
            {['pending', 'active', 'rejected'].includes(x.status) && (
              <button style={{ ...btn, background: '#555', color: '#fff' }} onClick={() => confirm('Olib tashlansinmi?') && act(x.id, 'remove')}>Olib tashlash</button>
            )}
            <button style={{ ...btn, background: '#ff6b6b' }}
              onClick={() => confirm("BUTUNLAY o'chirilsinmi?") && run(() => api('/api/admin/listings', 'DELETE', { id: x.id }))}>
              O'chirish
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
