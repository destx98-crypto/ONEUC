'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Ic from '../components/Icons';
import Banners from '../components/Banners';
import { api, fmt } from '../lib/client';

const ST = { pending: 'Kutilmoqda', paid: "To'langan", delivered: 'Yetkazildi', cancelled: 'Bekor qilindi', refunded: 'Qaytarildi' };
const ERR = {
  bad_pubg_id: "PUBG ID noto'g'ri. Faqat raqamlar (5-15 ta).",
  too_many: "Kutilayotgan buyurtmalar ko'p (3 ta). Avval ularni yakunlang.",
  bad_package: 'Paket topilmadi.',
};

export default function App() {
  const [boot, setBoot] = useState('loading');
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('shop');
  const [packs, setPacks] = useState([]);
  const [payInfo, setPayInfo] = useState('');
  const [news, setNews] = useState([]);
  const [banners, setBanners] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [sel, setSel] = useState(null);
  const [pubgId, setPubgId] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrders = () => api('/api/orders').then((d) => setOrders(d.orders)).catch(() => {});
  const loadAdmin = () => api('/api/admin/orders').then((d) => setAdminOrders(d.orders)).catch(() => {});

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.initData) { setBoot('nottg'); return; }
    tg.ready();
    tg.expand();
    const q = new URLSearchParams(window.location.search).get('tab');
    if (['news', 'orders', 'admin'].includes(q)) setTab(q);
    api('/api/auth', 'POST', { initData: tg.initData })
      .then(async (d) => {
        setMe(d.user);
        try { sessionStorage.setItem('oneuc_role', d.user.role); } catch {}
        const [p, n, b] = await Promise.all([
          api('/api/packages'),
          api('/api/news'),
          api('/api/banners').catch(() => ({ items: [] })),
        ]);
        setPacks(p.packages);
        setPayInfo(p.pay_info);
        setNews(n.news);
        setBanners(b.items);
        setBoot('ok');
      })
      .catch(() => setBoot('error'));
  }, []);

  useEffect(() => {
    if (boot !== 'ok') return;
    if (tab === 'orders') loadOrders();
    if (tab === 'admin') loadAdmin();
  }, [tab, boot]);

  const submit = async () => {
    setBusy(true);
    setErr('');
    try {
      await api('/api/orders', 'POST', { package_id: sel.id, pubg_id: pubgId });
      setSel(null);
      setPubgId('');
      setNote(payInfo);
      setTab('orders');
    } catch (e) {
      setErr(ERR[e.message] || e.message || 'Xatolik. Qayta urinib koʻring.');
    }
    setBusy(false);
  };

  const setStatus = async (id, status) => {
    try { await api('/api/admin/orders', 'POST', { id, status }); } catch {}
    loadAdmin();
  };

  const wrap = (c) => <div className="app"><div className="snow" />{c}</div>;
  if (boot === 'loading') return wrap(<div className="m">Yuklanmoqda...</div>);
  if (boot === 'nottg') return wrap(<div>Iltimos, Telegram orqali oching.</div>);
  if (boot === 'error') return wrap(<div>Xatolik. Mini App'ni yopib, qayta oching.</div>);

  const admin = me.role === 'admin';

  return (
    <div className="app">
      <div className="snow" />
      <div className="row" style={{ marginBottom: 14 }}>
        <h1 className="brand">ONE<span className="gold">UC</span></h1>
        <span className="m">Salom, {me.first_name}</span>
      </div>

      {tab === 'shop' && (
        <>
          {banners.length > 0 ? (
            <Banners items={banners} />
          ) : (
            <div className="card hero">
              <div>
                <b style={{ fontSize: 22 }}>UC do'kon</b>
                <div className="m">Paketni tanlang va buyurtma bering</div>
              </div>
              <div className="coin">UC</div>
            </div>
          )}
          <h2>UC paketlari</h2>
          <div className="grid">
            {packs.map((p, i) => (
              <button key={p.id} className="card pack" style={{ animationDelay: i * 70 + 'ms' }}
                onClick={() => { setSel(p); setErr(''); }}>
                <div className="coin sm">UC</div>
                <b>{p.uc_amount} UC</b>
                <div className="price">{fmt(p.price_uzs)}</div>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'news' && (
        <>
          <h2>Yangiliklar</h2>
          {news.length === 0 && <div className="m">Hozircha yangilik yo'q.</div>}
          {news.map((n) => (
            <div className="card" key={n.id}>
              {n.image_url && <img className="nimg" src={n.image_url} alt="" />}
              <b>{n.title}</b>
              <div className="m" style={{ margin: '6px 0' }}>{n.body}</div>
              {n.published_at && <div className="m">{new Date(n.published_at).toLocaleDateString('ru-RU')}</div>}
            </div>
          ))}
        </>
      )}

      {tab === 'orders' && (
        <>
          <h2>Buyurtmalarim</h2>
          <Link href="/deals" className="btn2"><Ic n="deals" size={18} /> Bitimlarim</Link>
          {note && (
            <div className="card okc" style={{ marginTop: 12 }}>
              <b>Buyurtma qabul qilindi.</b>
              <div className="m" style={{ marginTop: 6 }}>{note}</div>
            </div>
          )}
          {orders.length === 0 && <div className="m" style={{ marginTop: 12 }}>Hozircha buyurtma yo'q.</div>}
          {orders.map((o) => (
            <div className="card" key={o.id} style={{ marginTop: 12 }}>
              <div className="row">
                <b>{o.uc_packages?.uc_amount} UC</b>
                <span className={'st-' + o.status}>{ST[o.status]}</span>
              </div>
              <div className="m">PUBG ID: {o.pubg_id} · {fmt(o.amount_uzs)}</div>
              <div className="m">Buyurtma: {o.id.slice(0, 8)}</div>
            </div>
          ))}
        </>
      )}

      {tab === 'admin' && admin && (
        <>
          <h2>Admin</h2>
          <div className="chips">
            <Link href="/admin" className="chip">Sozlamalar</Link>
            <Link href="/admin/listings" className="chip">E'lonlar</Link>
            <Link href="/admin/deals" className="chip">Bitimlar</Link>
          </div>
          <h2>UC buyurtmalar</h2>
          {adminOrders.map((o) => (
            <div className="card" key={o.id}>
              <div className="row">
                <b>{o.uc_packages?.uc_amount} UC · {fmt(o.amount_uzs)}</b>
                <span className={'st-' + o.status}>{ST[o.status]}</span>
              </div>
              <div className="m">
                {o.users?.first_name} {o.users?.username ? '@' + o.users.username : ''} · PUBG ID {o.pubg_id}
              </div>
              <div className="m">Buyurtma: {o.id.slice(0, 8)}</div>
              {o.status === 'pending' && (
                <button className="btn2 ice" onClick={() => setStatus(o.id, 'paid')}>To'landi</button>
              )}
              {['pending', 'paid'].includes(o.status) && (
                <>
                  <button className="btn2 gold" onClick={() => setStatus(o.id, 'delivered')}>Yetkazildi</button>
                  <button className="btn2 red" onClick={() => setStatus(o.id, 'cancelled')}>Bekor</button>
                </>
              )}
            </div>
          ))}
        </>
      )}

      {sel && (
        <div className="modal" onClick={() => setSel(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 10 }}>
              <div>
                <b style={{ fontSize: 20 }}>{sel.uc_amount} UC</b>
                <div className="price">{fmt(sel.price_uzs)}</div>
              </div>
              <div className="coin sm">UC</div>
            </div>
            <input inputMode="numeric" placeholder="PUBG ID raqamingiz" value={pubgId}
              onChange={(e) => setPubgId(e.target.value)} />
            {err && <p style={{ color: '#FF8A80', margin: '0 0 10px' }}>{err}</p>}
            <button className="btn" disabled={busy} onClick={submit}>Buyurtma berish</button>
          </div>
        </div>
      )}

      <nav className="nav">
        <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}><Ic n="bag" /><span>Do'kon</span></button>
        <button className={tab === 'news' ? 'on' : ''} onClick={() => setTab('news')}><Ic n="news" /><span>Yangilik</span></button>
        <button className={tab === 'orders' ? 'on' : ''} onClick={() => { setNote(''); setTab('orders'); }}><Ic n="orders" /><span>Buyurtma</span></button>
        <Link href="/market"><Ic n="market" /><span>Bozor</span></Link>
                <Link href="/rewards"><Ic n="gift" /><span>Bonus</span></Link>
        {admin && (
          <button className={tab === 'admin' ? 'on' : ''} onClick={() => setTab('admin')}><Ic n="admin" /><span>Admin</span></button>
        )}
      </nav>
    </div>
  );
}
