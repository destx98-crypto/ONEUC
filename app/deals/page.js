'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import Chat from '../../components/Chat';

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

const ST = {
  awaiting_payment: "To'lov kutilmoqda",
  paid: "To'langan, sotuvchi yetkazadi",
  delivered: 'Yetkazildi, tasdiqlang',
  confirmed: "Tasdiqlandi, to'lov sotuvchiga o'tkaziladi",
  released: 'Yakunlandi',
  disputed: 'Nizo, admin ko\'rmoqda',
  refunded: 'Pul qaytarildi',
  cancelled: 'Bekor qilindi',
};
const box = { background: '#1c1c1e', borderRadius: 12, padding: 12, marginBottom: 10 };
const btn = { padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700, marginRight: 8, marginTop: 6 };
const fmt = (n) => Number(n).toLocaleString('ru-RU') + " so'm";

export default function Deals() {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState('');
  const [role, setRole] = useState('');
  const [pay, setPay] = useState('');
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await api('/api/deals');
      setItems(r.items); setMe(r.me); setRole(r.role); setPay(r.pay_info); setMsg('');
    } catch (e) { setMsg(e.message); }
  }, []);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action, reason) => {
    try { await api('/api/deals', 'PATCH', { id, action, reason }); await load(); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <div style={{ padding: 12, color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
        <Link href="/" style={{ color: '#f5a623' }}>← Bosh</Link>
        <Link href="/market" style={{ color: '#f5a623' }}>Bozor</Link>
        {role === 'admin' && <Link href="/admin/deals" style={{ color: '#f5a623' }}>Admin: bitimlar</Link>}
      </div>
      <h2 style={{ margin: '0 0 10px' }}>Bitimlarim</h2>
      {msg && <div style={{ ...box, color: '#ff6b6b' }}>{msg}</div>}
      {items.length === 0 && <div style={{ opacity: 0.6 }}>Bitimlar yo'q</div>}

      {items.map((d) => {
        const isBuyer = d.buyer_id === me;
        return (
          <div key={d.id} style={box}>
            {d.listing?.screenshots?.[0] && (
              <img src={d.listing.screenshots[0]} alt="" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
            )}
            <div style={{ opacity: 0.7, fontSize: 12 }}>
              {isBuyer ? 'Siz xaridorsiz' : 'Siz sotuvchisiz'} · Bitim {d.id.slice(0, 8)}
            </div>
            <b>{d.listing?.title}</b>
            <div style={{ color: '#f5a623', fontWeight: 700, margin: '6px 0' }}>{fmt(d.amount_uzs)}</div>
            <div style={{ fontSize: 14 }}>{ST[d.status]}</div>
            <div style={{ fontSize: 13, opacity: 0.7 }}>
              {isBuyer ? 'Sotuvchi: ' + (d.seller?.first_name || '') : 'Xaridor: ' + (d.buyer?.first_name || '')}
            </div>

            {isBuyer && d.status === 'awaiting_payment' && (
              <div style={{ fontSize: 14, margin: '8px 0', padding: 8, background: '#111', borderRadius: 8 }}>
                <b>To'lov:</b> {fmt(d.amount_uzs)}<br />
                {pay}<br />
                Izohga bitim raqamini yozing: <b>{d.id.slice(0, 8)}</b>. To'lovdan keyin admin tasdiqlaydi.
              </div>
            )}
            {!isBuyer && d.status === 'paid' && (
              <div style={{ fontSize: 14, margin: '8px 0', padding: 8, background: '#111', borderRadius: 8 }}>
                To'lov qabul qilindi. Akkaunt ma'lumotlarini pastdagi chatga yozing, keyin "Yetkazdim" ni bosing.
                Ma'lumotlar admin uchun ham ko'rinadi (nizo dalili).
              </div>
            )}
            {isBuyer && d.status === 'delivered' && (
              <div style={{ fontSize: 14, margin: '8px 0', padding: 8, background: '#111', borderRadius: 8 }}>
                Chatdagi ma'lumot bilan akkauntga kiring va tekshiring.
                Muddat: {d.review_deadline ? new Date(d.review_deadline).toLocaleString('ru-RU') : ''}.
                Hammasi to'g'ri bo'lsa tasdiqlang, aks holda nizo oching.
              </div>
            )}

            <div>
              {isBuyer && d.status === 'awaiting_payment' && (
                <button style={{ ...btn, background: '#888' }} onClick={() => confirm('Bitim bekor qilinsinmi?') && act(d.id, 'cancel')}>Bekor qilish</button>
              )}
              {!isBuyer && d.status === 'paid' && (
                <button style={btn} onClick={() => confirm('Ma\'lumot yetkazildimi?') && act(d.id, 'delivered')}>Yetkazdim</button>
              )}
              {isBuyer && d.status === 'delivered' && (
                <button style={btn} onClick={() => confirm('Tasdiqlaysizmi? Pul sotuvchiga o\'tadi.') && act(d.id, 'confirm')}>Tasdiqlayman</button>
              )}
              {['paid', 'delivered'].includes(d.status) && (
                <button style={{ ...btn, background: '#ff6b6b' }} onClick={() => {
                  const r = prompt('Nizo sababi');
                  if (r) act(d.id, 'dispute', r);
                }}>Nizo</button>
              )}
              {!['cancelled', 'refunded'].includes(d.status) && (
                <button style={{ ...btn, background: '#333', color: '#fff' }} onClick={() => setOpen(open === d.id ? '' : d.id)}>
                  {open === d.id ? 'Chatni yopish' : 'Chat'}
                </button>
              )}
            </div>
            {open === d.id && <Chat dealId={d.id} />}
          </div>
        );
      })}
    </div>
  );
}
