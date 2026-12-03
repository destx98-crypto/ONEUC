'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../components/Shell';
import Dialog from '../../components/Dialog';
import Chat from '../../components/Chat';
import Ic from '../../components/Icons';
import { api, fmt } from '../../lib/client';

const ST = {
  awaiting_payment: "To'lov kutilmoqda",
  paid: "To'langan, sotuvchi yetkazadi",
  delivered: 'Yetkazildi, tasdiqlang',
  confirmed: "Tasdiqlandi, to'lov sotuvchiga o'tkaziladi",
  released: 'Yakunlandi',
  disputed: "Nizo, admin ko'rmoqda",
  refunded: 'Pul qaytarildi',
  cancelled: 'Bekor qilindi',
};

export default function Deals() {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState('');
  const [role, setRole] = useState('');
  const [pay, setPay] = useState('');
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [dlg, setDlg] = useState(null);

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
  const ask = (text, onYes, extra = {}) => setDlg({ text, onYes, ...extra });

  return (
    <Shell title="Bitimlarim" active="deals">
      {role === 'admin' && (
        <Link href="/admin/deals" className="btn2"><Ic n="admin" size={16} /> Admin: bitimlar</Link>
      )}
      {msg && <div className="card err">{msg}</div>}
      {items.length === 0 && <div className="m">Bitimlar yo'q</div>}

      {items.map((d) => {
        const isBuyer = d.buyer_id === me;
        return (
          <div key={d.id} className="card">
            {d.listing?.screenshots?.[0] && <img className="nimg" src={d.listing.screenshots[0]} alt="" />}
            <div className="m">{isBuyer ? 'Siz xaridorsiz' : 'Siz sotuvchisiz'} · Bitim {d.id.slice(0, 8)}</div>
            <b>{d.listing?.title}</b>
            <div className="price" style={{ margin: '6px 0' }}>{fmt(d.amount_uzs)}</div>
            <div className={'st-' + d.status} style={{ fontWeight: 700 }}>{ST[d.status]}</div>
            <div className="m">
              {isBuyer ? 'Sotuvchi: ' + (d.seller?.first_name || '') : 'Xaridor: ' + (d.buyer?.first_name || '')}
            </div>

            {isBuyer && d.status === 'awaiting_payment' && (
              <div className="info">
                <b>To'lov:</b> {fmt(d.amount_uzs)}<br />
                {pay}<br />
                Izohga bitim raqamini yozing: <b>{d.id.slice(0, 8)}</b>. To'lovdan keyin admin tasdiqlaydi.
              </div>
            )}
            {!isBuyer && d.status === 'paid' && (
              <div className="info">
                To'lov qabul qilindi. Akkaunt ma'lumotlarini pastdagi chatga yozing, keyin "Yetkazdim" ni bosing.
                Ma'lumotlar admin uchun ham ko'rinadi (nizo dalili).
              </div>
            )}
            {isBuyer && d.status === 'delivered' && (
              <div className="info">
                Chatdagi ma'lumot bilan akkauntga kiring va tekshiring.
                Muddat: {d.review_deadline ? new Date(d.review_deadline).toLocaleString('ru-RU') : ''}.
                Hammasi to'g'ri bo'lsa tasdiqlang, aks holda nizo oching.
              </div>
            )}

            <div>
              {isBuyer && d.status === 'awaiting_payment' && (
                <button className="btn2" onClick={() => ask('Bitim bekor qilinsinmi?', () => act(d.id, 'cancel'), { yes: 'Bekor qilish', danger: true })}>
                  Bekor qilish
                </button>
              )}
              {!isBuyer && d.status === 'paid' && (
                <button className="btn2 gold" onClick={() => ask("Ma'lumot yetkazildimi?", () => act(d.id, 'delivered'), { yes: 'Yetkazdim' })}>
                  Yetkazdim
                </button>
              )}
              {isBuyer && d.status === 'delivered' && (
                <button className="btn2 gold" onClick={() => ask("Tasdiqlaysizmi? Pul sotuvchiga o'tadi.", () => act(d.id, 'confirm'), { yes: 'Tasdiqlayman' })}>
                  Tasdiqlayman
                </button>
              )}
              {['paid', 'delivered'].includes(d.status) && (
                <button className="btn2 red" onClick={() => ask('Nizo sababini yozing', (r) => act(d.id, 'dispute', r),
                  { input: true, min: 5, ph: 'Nima bo\'ldi? (kamida 5 belgi)', yes: 'Nizo ochish', danger: true })}>
                  Nizo
                </button>
              )}
              {!['cancelled', 'refunded'].includes(d.status) && (
                <button className="btn2" onClick={() => setOpen(open === d.id ? '' : d.id)}>
                  {open === d.id ? 'Chatni yopish' : 'Chat'}
                </button>
              )}
            </div>
            {open === d.id && <Chat dealId={d.id} />}
          </div>
        );
      })}
      <Dialog dlg={dlg} close={() => setDlg(null)} />
    </Shell>
  );
}
