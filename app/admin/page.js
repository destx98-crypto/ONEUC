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

const box = { background: '#1c1c1e', borderRadius: 12, padding: 12, marginBottom: 10 };
const inp = { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #333', background: '#111', color: '#fff', marginBottom: 8, boxSizing: 'border-box' };
const btn = { padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700 };

export default function Admin() {
  const [tab, setTab] = useState('news');
  const [news, setNews] = useState([]);
  const [pk, setPk] = useState([]);
  const [msg, setMsg] = useState('');
  const [nf, setNf] = useState({ title: '', body: '', image_url: '' });
  const [pf, setPf] = useState({ uc_amount: '', price_uzs: '', sort: '' });

  const load = useCallback(async () => {
    try {
      const [n, p] = await Promise.all([api('/api/admin/news'), api('/api/admin/packages')]);
      setNews(n.items); setPk(p.items); setMsg('');
    } catch (e) { setMsg(e.message); }
  }, []);

  useEffect(() => {
    window.Telegram?.WebApp?.ready();
    load();
  }, [load]);

  const run = async (fn) => { try { await fn(); await load(); } catch (e) { setMsg(e.message); } };

  return (
    <div style={{ padding: 12, color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
        <Link href="/" style={{ color: '#f5a623' }}>← Bosh</Link>
        <Link href="/admin" style={{ color: '#f5a623' }}>Yangilik/Paket</Link>
        <Link href="/admin/listings" style={{ color: '#f5a623' }}>E'lonlar</Link>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button style={{ ...btn, opacity: tab === 'news' ? 1 : 0.5 }} onClick={() => setTab('news')}>Yangiliklar</button>
        <button style={{ ...btn, opacity: tab === 'pk' ? 1 : 0.5 }} onClick={() => setTab('pk')}>Paketlar</button>
      </div>
      {msg && <div style={{ ...box, color: '#ff6b6b' }}>{msg}</div>}

      {tab === 'news' && (
        <>
          <div style={box}>
            <input style={inp} placeholder="Sarlavha" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
            <textarea style={{ ...inp, minHeight: 70 }} placeholder="Matn" value={nf.body} onChange={(e) => setNf({ ...nf, body: e.target.value })} />
            <input style={inp} placeholder="Rasm havolasi (https://)" value={nf.image_url} onChange={(e) => setNf({ ...nf, image_url: e.target.value })} />
            <button style={btn} onClick={() => run(async () => {
              await api('/api/admin/news', 'POST', { ...nf, is_published: true });
              setNf({ title: '', body: '', image_url: '' });
            })}>E'lon qilish</button>
          </div>
          {news.map((n) => (
            <div key={n.id} style={box}>
              <b>{n.title}</b>
              <div style={{ opacity: 0.7, fontSize: 13, margin: '4px 0' }}>{n.is_published ? 'Chop etilgan' : 'Yashirin'}</div>
              <button style={btn} onClick={() => run(() => api('/api/admin/news', 'PATCH', { id: n.id, is_published: !n.is_published }))}>
                {n.is_published ? 'Yashirish' : 'Chop etish'}
              </button>
            </div>
          ))}
        </>
      )}

      {tab === 'pk' && (
        <>
          <div style={box}>
            <input style={inp} type="number" placeholder="UC miqdori" value={pf.uc_amount} onChange={(e) => setPf({ ...pf, uc_amount: e.target.value })} />
            <input style={inp} type="number" placeholder="Narx (so'm)" value={pf.price_uzs} onChange={(e) => setPf({ ...pf, price_uzs: e.target.value })} />
            <input style={inp} type="number" placeholder="Tartib" value={pf.sort} onChange={(e) => setPf({ ...pf, sort: e.target.value })} />
            <button style={btn} onClick={() => run(async () => {
              await api('/api/admin/packages', 'POST', pf);
              setPf({ uc_amount: '', price_uzs: '', sort: '' });
            })}>Qo'shish</button>
          </div>
          {pk.map((p) => (
            <div key={p.id} style={{ ...box, opacity: p.is_active ? 1 : 0.5 }}>
              <b>{p.uc_amount} UC</b>
              <input
                style={{ ...inp, marginTop: 8 }} type="number" defaultValue={p.price_uzs}
                onBlur={(e) => Number(e.target.value) !== Number(p.price_uzs) &&
                  run(() => api('/api/admin/packages', 'PATCH', { id: p.id, price_uzs: e.target.value }))}
              />
              <button style={btn} onClick={() => run(() => api('/api/admin/packages', 'PATCH', { id: p.id, is_active: !p.is_active }))}>
                {p.is_active ? "O'chirib qo'yish" : 'Yoqish'}
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
