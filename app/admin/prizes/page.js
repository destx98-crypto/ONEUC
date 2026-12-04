'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../../components/Shell';
import AdminNav from '../../../components/AdminNav';
import Dialog from '../../../components/Dialog';
import { api } from '../../../lib/client';

const TABS = [['pending', 'Kutilmoqda'], ['delivered', 'Berilgan'], ['rejected', 'Rad']];
const PN = { uc60: '60 UC', rp: 'Royale Pass' };

export default function AdminPrizes() {
  const [st, setSt] = useState('pending');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [dlg, setDlg] = useState(null);

  const load = useCallback(async () => {
    try { const r = await api('/api/admin/prizes?status=' + st); setItems(r.items); setMsg(''); }
    catch (e) { setMsg(e.message); }
  }, [st]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const act = (id, action, text, danger) => setDlg({
    text, danger, yes: 'Tasdiqlash',
    onYes: async () => {
      try { await api('/api/admin/prizes', 'PATCH', { id, action }); await load(); }
      catch (e) { setMsg(e.message); }
    },
  });

  return (
    <Shell title="Sovrinlar" active="admin">
      <AdminNav />
      <div className="chips">
        {TABS.map(([k, n]) => (
          <button key={k} className={'chip' + (st === k ? ' on' : '')} onClick={() => setSt(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className="card err">{msg}</div>}
      {items.length === 0 && <div className="m">Bo'sh</div>}
      {items.map((p) => (
        <div key={p.id} className="card">
          <div className="row">
            <b>{PN[p.prize]}</b>
            <span className="m">{new Date(p.created_at).toLocaleString('ru-RU')}</span>
          </div>
          <div className="m">
            {p.user?.first_name} {p.user?.username ? '@' + p.user.username : ''} ({p.user?.telegram_id})
          </div>
          <div style={{ margin: '6px 0' }}>PUBG ID: <b>{p.pubg_id || 'hali kiritilmagan'}</b></div>
          {p.status === 'pending' && (
            <div>
              <button className="btn2 gold" disabled={!p.pubg_id}
                onClick={() => act(p.id, 'delivered', `${PN[p.prize]} PUBG ID ${p.pubg_id} ga berildimi?`)}>Berildi</button>
              <button className="btn2 red" onClick={() => act(p.id, 'rejected', 'Sovrin rad etilsinmi?', true)}>Rad</button>
            </div>
          )}
        </div>
      ))}
      <Dialog dlg={dlg} close={() => setDlg(null)} />
    </Shell>
  );
}
