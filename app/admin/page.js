'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../components/Shell';
import AdminNav from '../../components/AdminNav';
import Ic from '../../components/Icons';
import { api, uploadImage } from '../../lib/client';

export default function Admin() {
  const [tab, setTab] = useState('banner');
  const [banners, setBanners] = useState([]);
  const [news, setNews] = useState([]);
  const [pk, setPk] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [links, setLinks] = useState({});
  const [nf, setNf] = useState({ title: '', body: '', image_url: '' });
  const [pf, setPf] = useState({ uc_amount: '', price_uzs: '', sort: '' });

  const load = useCallback(async () => {
    try {
      const [b, n, p] = await Promise.all([
        api('/api/admin/banners'), api('/api/admin/news'), api('/api/admin/packages'),
      ]);
      setBanners(b.items); setNews(n.items); setPk(p.items); setMsg('');
    } catch (e) { setMsg(e.message); }
  }, []);

  useEffect(() => { window.Telegram?.WebApp?.ready(); load(); }, [load]);

  const run = async (fn) => { try { await fn(); await load(); } catch (e) { setMsg(e.message); } };

  const pickBanner = async (b, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('b' + b.id);
    await run(async () => {
      const url = await uploadImage(file);
      await api('/api/admin/banners', 'PATCH', { id: b.id, image_url: url });
    });
    setBusy('');
  };

  const pickNews = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy('n');
    try { setNf((p) => ({ ...p })); const url = await uploadImage(file); setNf((p) => ({ ...p, image_url: url })); }
    catch (er) { setMsg(er.message); }
    setBusy('');
  };

  return (
    <Shell title="Admin" active="admin">
      <AdminNav />
      <div className="chips">
        {[['banner', 'Bannerlar'], ['news', 'Yangiliklar'], ['pk', 'Paketlar']].map(([k, n]) => (
          <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className="card err">{msg}</div>}

      {tab === 'banner' && (
        <>
          <div className="m" style={{ marginBottom: 10 }}>Tavsiya etilgan rasm o'lchami: 1200×500. Havola ixtiyoriy (masalan https://t.me/kanal). Havolasiz banner bosilmaydi.</div>
          {banners.map((b) => (
            <div className="card" key={b.id}>
              <div className="row">
                <b>Banner {b.slot}</b>
                <span className={b.is_active ? 'st-active' : 'st-cancelled'}>{b.is_active ? 'Faol' : 'Faol emas'}</span>
              </div>
              {b.image_url ? <img className="nimg" style={{ marginTop: 8 }} src={b.image_url} alt="" /> : <div className="m" style={{ margin: '8px 0' }}>Rasm yo'q</div>}
              <label className="btn2">
                <Ic n="plus" size={16} /> {busy === 'b' + b.id ? 'Yuklanmoqda...' : 'Rasm tanlash'}
                <input type="file" accept="image/*" onChange={(e) => pickBanner(b, e)} />
              </label>
              <input style={{ marginTop: 10 }} placeholder="Havola (https://t.me/... ixtiyoriy)"
                value={links[b.id] ?? b.link_url ?? ''}
                onChange={(e) => setLinks({ ...links, [b.id]: e.target.value })} />
              <button className="btn2 ice" onClick={() => run(() => api('/api/admin/banners', 'PATCH', { id: b.id, link_url: links[b.id] ?? b.link_url ?? '' }))}>
                Havolani saqlash
              </button>
              <button className={'btn2 ' + (b.is_active ? 'red' : 'gold')}
                onClick={() => run(() => api('/api/admin/banners', 'PATCH', { id: b.id, is_active: !b.is_active }))}>
                {b.is_active ? "O'chirib qo'yish" : 'Yoqish'}
              </button>
            </div>
          ))}
        </>
      )}

      {tab === 'news' && (
        <>
          <div className="card">
            <input placeholder="Sarlavha" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
            <textarea placeholder="Matn" value={nf.body} onChange={(e) => setNf({ ...nf, body: e.target.value })} />
            {nf.image_url && <img className="nimg" src={nf.image_url} alt="" />}
            <label className="btn2">
              <Ic n="plus" size={16} /> {busy === 'n' ? 'Yuklanmoqda...' : 'Rasm tanlash'}
              <input type="file" accept="image/*" onChange={pickNews} />
            </label>
            <button className="btn" style={{ marginTop: 10 }} onClick={() => run(async () => {
              await api('/api/admin/news', 'POST', { ...nf, is_published: true });
              setNf({ title: '', body: '', image_url: '' });
            })}>E'lon qilish</button>
          </div>
          {news.map((n) => (
            <div key={n.id} className="card">
              <b>{n.title}</b>
              <div className="m" style={{ margin: '4px 0' }}>{n.is_published ? 'Chop etilgan' : 'Yashirin'}</div>
              <button className="btn2" onClick={() => run(() => api('/api/admin/news', 'PATCH', { id: n.id, is_published: !n.is_published }))}>
                {n.is_published ? 'Yashirish' : 'Chop etish'}
              </button>
            </div>
          ))}
        </>
      )}

      {tab === 'pk' && (
        <>
          <div className="card">
            <input type="number" inputMode="numeric" placeholder="UC miqdori" value={pf.uc_amount} onChange={(e) => setPf({ ...pf, uc_amount: e.target.value })} />
            <input type="number" inputMode="numeric" placeholder="Narx (so'm)" value={pf.price_uzs} onChange={(e) => setPf({ ...pf, price_uzs: e.target.value })} />
            <input type="number" inputMode="numeric" placeholder="Tartib" value={pf.sort} onChange={(e) => setPf({ ...pf, sort: e.target.value })} />
            <button className="btn" onClick={() => run(async () => {
              await api('/api/admin/packages', 'POST', pf);
              setPf({ uc_amount: '', price_uzs: '', sort: '' });
            })}>Qo'shish</button>
          </div>
          {pk.map((p) => (
            <div key={p.id} className="card" style={{ opacity: p.is_active ? 1 : 0.55 }}>
              <b>{p.uc_amount} UC</b>
              <input style={{ marginTop: 8 }} type="number" inputMode="numeric" defaultValue={p.price_uzs}
                onBlur={(e) => Number(e.target.value) !== Number(p.price_uzs) &&
                  run(() => api('/api/admin/packages', 'PATCH', { id: p.id, price_uzs: e.target.value }))} />
              <button className={'btn2 ' + (p.is_active ? 'red' : 'gold')}
                onClick={() => run(() => api('/api/admin/packages', 'PATCH', { id: p.id, is_active: !p.is_active }))}>
                {p.is_active ? "O'chirib qo'yish" : 'Yoqish'}
              </button>
            </div>
          ))}
        </>
      )}
    </Shell>
  );
}
