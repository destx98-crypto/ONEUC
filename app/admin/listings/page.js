'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../../components/Shell';
import AdminNav from '../../../components/AdminNav';
import Dialog from '../../../components/Dialog';
import { api, fmt } from '../../../lib/client';

const TABS = [
  ['pending', 'Kutilmoqda'], ['active', 'Faol'], ['reserved', 'Band'], ['sold', 'Sotilgan'],
  ['rejected', 'Rad'], ['removed', 'Olib tashlangan'],
];

export default function AdminListings() {
  const [st, setSt] = useState('pending');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [dlg, setDlg] = useState(null);

  const load = useCallback(async () => {
    try { const r = await api('/api/admin/listings?status=' + st); setItems(r.items); setMsg(''); }
    catch (e) { setMsg(e.message); }
  }, [st]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn) => { try { await fn(); await load(); } catch (e) { setMsg(e.message); } };
  const act = (id, action, reason) => run(() => api('/api/admin/listings', 'PATCH', { id, action, reason }));

  return (
    <Shell title="E'lonlar" active="admin">
      <AdminNav />
      <div className="chips">
        {TABS.map(([k, n]) => (
          <button key={k} className={'chip' + (st === k ? ' on' : '')} onClick={() => setSt(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className="card err">{msg}</div>}
      {items.length === 0 && <div className="m">Bo'sh</div>}
      {items.map((x) => (
        <div key={x.id} className="card">
          {x.screenshots?.length > 0 && (
            <div className="shots">{x.screenshots.map((s) => <img key={s} src={s} alt="" />)}</div>
          )}
          <div className="m">
            {x.category} · {x.seller?.first_name || ''} {x.seller?.username ? '@' + x.seller.username : ''} ({x.seller?.telegram_id})
          </div>
          <b>{x.title}</b>
          <div className="m" style={{ margin: '6px 0' }}>{x.description}</div>
          <div className="m">{JSON.stringify(x.details)}</div>
          <div className="price">{fmt(x.price_uzs)}</div>
          <div>
            {x.status === 'pending' && (
              <>
                <button className="btn2 gold" onClick={() => act(x.id, 'approve')}>Tasdiqlash</button>
                <button className="btn2" onClick={() => setDlg({
                  text: 'Rad etish sababi (ixtiyoriy)', input: true, min: 0, yes: 'Rad etish', danger: true,
                  onYes: (r) => act(x.id, 'reject', r),
                })}>Rad etish</button>
              </>
            )}
            {['pending', 'active', 'rejected', 'sold'].includes(x.status) && (
              <button className="btn2" onClick={() => setDlg({
                text: 'Olib tashlansinmi?', yes: 'Olib tashlash', onYes: () => act(x.id, 'remove'),
              })}>Olib tashlash</button>
            )}
            <button className="btn2 red" onClick={() => setDlg({
              text: "BUTUNLAY o'chirilsinmi? (bitimi bor e'lon o'chmaydi)", yes: "O'chirish", danger: true,
              onYes: () => run(() => api('/api/admin/listings', 'DELETE', { id: x.id })),
            })}>O'chirish</button>
          </div>
        </div>
      ))}
      <Dialog dlg={dlg} close={() => setDlg(null)} />
    </Shell>
  );
}
