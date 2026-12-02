'use client';
import { useEffect, useState } from 'react';

const ST = {
  pending: 'Kutilmoqda',
  paid: "To'langan",
  delivered: 'Yetkazildi',
  cancelled: 'Bekor qilindi',
  refunded: 'Qaytarildi',
};
const ERR = {
  bad_pubg_id: "PUBG ID noto'g'ri. Faqat raqamlar (5-15 ta).",
  too_many: "Kutilayotgan buyurtmalar ko'p (3 ta). Avval ularni yakunlang.",
  bad_package: 'Paket topilmadi.',
};
const som = (n) => Number(n).toLocaleString('ru-RU') + " so'm";

export default function App() {
  const [boot, setBoot] = useState('loading');
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('shop');
  const [packs, setPacks] = useState([]);
  const [payInfo, setPayInfo] = useState('');
  const [news, setNews] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [sel, setSel] = useState(null);
  const [pubgId, setPubgId] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const api = async (path, opts = {}) => {
    const r = await fetch(path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        'x-init-data': window.Telegram?.WebApp?.initData || '',
      },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'error');
    return d;
  };

  const loadOrders = () => api('/api/orders').then((d) => setOrders(d.orders)).catch(() => {});
  const loadAdmin = () => api('/api/admin/orders').then((d) => setAdminOrders(d.orders)).catch(() => {});

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.initData) {
      setBoot('nottg');
      return;
    }
    tg.ready();
    tg.expand();
    api('/api/auth', { method: 'POST', body: JSON.stringify({ initData: tg.initData }) })
      .then(async (d) => {
        setMe(d.user);
        const [p, n] = await Promise.all([api('/api/packages'), api('/api/news')]);
        setPacks(p.packages);
        setPayInfo(p.pay_info);
        setNews(n.news);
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
      await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ package_id: sel.id, pubg_id: pubgId }),
      });
      setSel(null);
      setPubgId('');
      setNote(payInfo);
      setTab('orders');
    } catch (e) {
      setErr(ERR[e.message] || 'Xatolik. Qayta urinib koʻring.');
    }
    setBusy(false);
  };

  const setStatus = async (id, status) => {
    try {
      await api('/api/admin/orders', { method: 'POST', body: JSON.stringify({ id, status }) });
    } catch {}
    loadAdmin();
  };

  if (boot === 'loading') return <div className="app">Yuklanmoqda...</div>;
  if (boot === 'nottg') return <div className="app">Iltimos, Telegram orqali oching.</div>;
  if (boot === 'error') return <div className="app">Xatolik. Qayta urinib ko'ring.</div>;

  return (
    <div className="app">
      <h1>ONE<span className="gold">UC</span></h1>

      {tab === 'shop' && (
        <>
          <div className="card row">
            <div>
              <b style={{ fontSize: 22 }}>UC do'kon</b>
              <div className="m">Salom, {me.first_name}! Paketni tanlang.</div>
            </div>
            <div className="coin">UC</div>
          </div>
          <div className="grid">
            {packs.map((p) => (
              <button key={p.id} className="card pack" onClick={() => { setSel(p); setErr(''); }}>
                <div className="m">{p.uc_amount} UC</div>
                <div className="price">{som(p.price_uzs)}</div>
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
              <b>{n.title}</b>
              <div className="m" style={{ marginTop: 6 }}>{n.body}</div>
            </div>
          ))}
        </>
      )}

      {tab === 'orders' && (
        <>
          <h2>Buyurtmalarim</h2>
          {note && (
            <div className="card">
              <b className="ok">Buyurtma qabul qilindi.</b>
              <div className="m" style={{ marginTop: 6 }}>{note}</div>
            </div>
          )}
          {orders.length === 0 && <div className="m">Hozircha buyurtma yo'q.</div>}
          {orders.map((o) => (
            <div className="card" key={o.id}>
              <div className="row">
                <b>{o.uc_packages?.uc_amount} UC</b>
                <span className={`st-${o.status}`}>{ST[o.status]}</span>
              </div>
              <div className="m">PUBG ID: {o.pubg_id} · {som(o.amount_uzs)}</div>
              <div className="m">Buyurtma: {o.id.slice(0, 8)}</div>
            </div>
          ))}
        </>
      )}

      {tab === 'admin' && me.role === 'admin' && (
        <>
          <h2>Admin</h2>
          <div className="card">
            <a href="/admin" style={{ color: '#f5a623', display: 'block', marginBottom: 10 }}>Yangilik va paketlar →</a>
            <a href="/admin/listings" style={{ color: '#f5a623', display: 'block' }}>E'lonlarni tasdiqlash →</a>
          </div>
          <h2>Buyurtmalar</h2>
          {adminOrders.map((o) => (
            <div className="card" key={o.id}>
              <div className="row">
                <b>{o.uc_packages?.uc_amount} UC · {som(o.amount_uzs)}</b>
                <span className={`st-${o.status}`}>{ST[o.status]}</span>
              </div>
              <div className="m">
                {o.users?.first_name} {o.users?.username ? '@' + o.users.username : ''} · PUBG ID {o.pubg_id}
              </div>
              <div className="m">Buyurtma: {o.id.slice(0, 8)}</div>
              {o.status === 'pending' && (
                <button className="btn2" onClick={() => setStatus(o.id, 'paid')}>To'landi</button>
              )}
              {['pending', 'paid'].includes(o.status) && (
                <>
                  <button className="btn2" onClick={() => setStatus(o.id, 'delivered')}>Yetkazildi</button>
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
            <b style={{ fontSize: 20 }}>{sel.uc_amount} UC</b>
            <div className="price">{som(sel.price_uzs)}</div>
            <input
              inputMode="numeric"
              placeholder="PUBG ID raqamingiz"
              value={pubgId}
              onChange={(e) => setPubgId(e.target.value)}
            />
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={busy} onClick={submit}>Buyurtma berish</button>
          </div>
        </div>
      )}

      <div className="tabs">
        <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>Do'kon</button>
        <button className={tab === 'news' ? 'on' : ''} onClick={() => setTab('news')}>Yangilik</button>
        <button className={tab === 'orders' ? 'on' : ''} onClick={() => { setNote(''); setTab('orders'); }}>Buyurtma</button>
        <button onClick={() => { window.location.href = '/market'; }}>Bozor</button>
        {me.role === 'admin' && (
          <button className={tab === 'admin' ? 'on' : ''} onClick={() => setTab('admin')}>Admin</button>
        )}
      </div>
    </div>
  );
}
