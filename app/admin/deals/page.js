'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../../components/Shell';
import AdminNav from '../../../components/AdminNav';
import Dialog from '../../../components/Dialog';
import Chat from '../../../components/Chat';
import { api, fmt } from '../../../lib/client';

const TABS = [
  ['awaiting_payment', "To'lov kutilmoqda"], ['paid', "To'langan"], ['delivered', 'Yetkazilgan'],
  ['disputed', 'Nizo'], ['confirmed', 'Tasdiqlangan'], ['released', 'Yakunlangan'],
  ['refunded', 'Qaytarilgan'], ['cancelled', 'Bekor'],
];
const person = (u) => (u ? `${u.first_name || ''} ${u.username ? '@' + u.username : ''} (${u.telegram_id})` : '');

export default function AdminDeals() {
  const [st, setSt] = useState('awaiting_payment');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [dlg, setDlg] = useState(null);

  const load = useCallback(async () => {
    try { const r = await api('/api/admin/deals?status=' + st); setItems(r.items); setMsg(''); }
    catch (e) { setMsg(e.message); }
  }, [st]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const act = (id, action, text, danger) => setDlg({
    text, danger, yes: 'Tasdiqlash',
    onYes: async () => {
      try { await api('/api/admin/deals', 'PATCH', { id, action }); await load(); }
      catch (e) { setMsg(e.message); }
    },
  });

  return (
    <Shell title="Bitimlar" active="admin">
      <AdminNav />
      <div className="chips">
        {TABS.map(([k, n]) => (
          <button key={k} className={'chip' + (st === k ? ' on' : '')} onClick={() => setSt(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className="card err">{msg}</div>}
      {items.length === 0 && <div className="m">Bo'sh</div>}

      {items.map((d) => {
        const late = d.status === 'delivered' && d.review_deadline && new Date(d.review_deadline) < new Date();
        const payout = Number(d.amount_uzs) - Number(d.commission_uzs);
        const dispute = (d.disputes || []).find((x) => x.status === 'open') || (d.disputes || [])[0];
        return (
          <div key={d.id} className="card">
            <div className="m">Bitim {d.id.slice(0, 8)}</div>
            <b>{d.listing?.title}</b>
            <div className="price" style={{ margin: '6px 0' }}>{fmt(d.amount_uzs)}</div>
            <div className="m">Komissiya: {fmt(d.commission_uzs)} · Sotuvchiga: {fmt(payout)}</div>
            <div className="m">Xaridor: {person(d.buyer)}</div>
            <div className="m">Sotuvchi: {person(d.seller)}</div>
            {d.review_deadline && (
              <div className="m" style={{ color: late ? '#FF8A80' : undefined }}>
                Muddat: {new Date(d.review_deadline).toLocaleString('ru-RU')}{late ? " (o'tgan)" : ''}
              </div>
            )}
            {dispute && <div style={{ color: '#FF8A80', marginTop: 6 }}>Nizo: {dispute.reason}</div>}
            <div>
              {d.status === 'awaiting_payment' && (
                <>
                  <button className="btn2 gold" onClick={() => act(d.id, 'paid', "To'lov kelganini tasdiqlaysizmi?")}>To'landi</button>
                  <button className="btn2" onClick={() => act(d.id, 'cancel', 'Bekor qilinsinmi?', true)}>Bekor</button>
                </>
              )}
              {['delivered', 'confirmed', 'disputed'].includes(d.status) && (
                <button className="btn2 gold" onClick={() => act(d.id, 'release', `Sotuvchiga ${fmt(payout)} to'langanini tasdiqlaysizmi?`)}>
                  Sotuvchiga to'lash
                </button>
              )}
              {['paid', 'delivered', 'disputed'].includes(d.status) && (
                <button className="btn2 red" onClick={() => act(d.id, 'refund', `Xaridorga ${fmt(d.amount_uzs)} qaytarildimi?`, true)}>Qaytarish</button>
              )}
              <button className="btn2" onClick={() => setOpen(open === d.id ? '' : d.id)}>
                {open === d.id ? 'Chatni yopish' : 'Chat'}
              </button>
            </div>
            {open === d.id && <Chat dealId={d.id} />}
          </div>
        );
      })}
      <Dialog dlg={dlg} close={() => setDlg(null)} />
    </Shell>
  );
}
