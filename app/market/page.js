'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import Shell from '../../components/Shell';
import Dialog from '../../components/Dialog';
import Ic from '../../components/Icons';
import { api, uploadImage, fmt } from '../../lib/client';

const CAT = { account: ['Akkaunt', 'user'], xsuit: ['X-kostyum', 'shirt'], skin: ['Skin', 'spark'] };
const ST = { pending: 'Tekshirilmoqda', active: 'Faol', rejected: 'Rad etilgan', reserved: 'Band', sold: 'Sotilgan' };
const REMOVABLE = ['pending', 'active', 'rejected', 'sold'];
const empty = { category: 'account', title: '', description: '', price_uzs: '', level: '', xsuit_count: '', shots: [] };
const MAX_SHOTS = 5;

export default function Market() {
  const router = useRouter();
  const [tab, setTab] = useState('list');
  const [cat, setCat] = useState('');
  const [items, setItems] = useState([]);
  const [mine, setMine] = useState([]);
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState('');
  const [up, setUp] = useState(false);
  const [zoom, setZoom] = useState('');
  const [dlg, setDlg] = useState(null);

  const load = useCallback(async () => {
    try {
      if (tab === 'list') {
        const r = await api('/api/listings' + (cat ? '?category=' + cat : ''));
        setItems(r.items);
      } else if (tab === 'mine') {
        const r = await api('/api/listings?mine=1');
        setMine(r.items);
      }
      setMsg('');
    } catch (e) { setMsg(e.message); }
  }, [tab, cat]);

  useEffect(() => { window.Telegram?.WebApp?.ready(); }, []);
  useEffect(() => { load(); }, [load]);

  const pick = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_SHOTS - f.shots.length);
    e.target.value = '';
    if (!files.length) return;
    setUp(true); setMsg('');
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadImage(file));
      setF((p) => ({ ...p, shots: [...p.shots, ...urls].slice(0, MAX_SHOTS) }));
    } catch (er) { setMsg(er.message); }
    setUp(false);
  };

  const submit = async () => {
    setOk(''); setMsg('');
    try {
      await api('/api/listings', 'POST', {
        category: f.category,
        title: f.title,
        description: f.description,
        price_uzs: Number(f.price_uzs),
        details: { level: f.level, xsuit_count: f.xsuit_count },
        screenshots: f.shots,
      });
      setF(empty);
      setOk("E'lon yuborildi. Admin tasdiqlagach ko'rinadi.");
    } catch (e) { setMsg(e.message); }
  };

  const removeOwn = (x) => setDlg({
    text: "E'lon ro'yxatingizdan olib tashlansinmi?", yes: 'Olib tashlash', danger: true,
    onYes: async () => {
      try { await api('/api/listings', 'PATCH', { id: x.id }); await load(); } catch (e) { setMsg(e.message); }
    },
  });

  const buy = (x) => setDlg({
    text: `"${x.title}" ni ${fmt(x.price_uzs)} ga sotib olasizmi?`, yes: 'Sotib olish',
    onYes: async () => {
      try { await api('/api/deals', 'POST', { listing_id: x.id }); router.push('/deals'); }
      catch (e) { setMsg(e.message); await load(); }
    },
  });

  const card = (x, own) => {
    const [cn, ci] = CAT[x.category] || [x.category, 'spark'];
    return (
      <div className="card" key={x.id}>
        {x.screenshots?.length > 0 && (
          <div className="shots">
            {x.screenshots.map((s) => <img key={s} src={s} alt="" onClick={() => setZoom(s)} />)}
          </div>
        )}
        <div className="row">
          <span className="tag"><Ic n={ci} size={15} /> {cn}</span>
          {own && <span className={'st-' + x.status}>{ST[x.status] || x.status}</span>}
        </div>
        <b style={{ display: 'block', marginTop: 6 }}>{x.title}</b>
        {x.description && <div className="m" style={{ margin: '6px 0' }}>{x.description}</div>}
        <div className="m">
          {x.details?.level && <span>Level: {x.details.level} </span>}
          {x.details?.xsuit_count && <span>X-kostyum: {x.details.xsuit_count}</span>}
        </div>
        <div className="price" style={{ margin: '8px 0' }}>{fmt(x.price_uzs)}</div>
        {own
          ? REMOVABLE.includes(x.status) && (
              <button className="btn2 red" onClick={() => removeOwn(x)}>Olib tashlash</button>
            )
          : <button className="btn" onClick={() => buy(x)}><Ic n="deals" size={18} /> Xavfsiz sotib olish</button>}
      </div>
    );
  };

  return (
    <Shell title="Bozor" active="market">
      <div className="chips">
        {[['list', 'Bozor'], ['add', 'Sotish'], ['mine', 'Meniki']].map(([k, n]) => (
          <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{n}</button>
        ))}
      </div>
      {msg && <div className="card err">{msg}</div>}
      {ok && <div className="card okc">{ok}</div>}

      {tab === 'list' && (
        <>
          <div className="chips">
            <button className={'chip' + (cat === '' ? ' on' : '')} onClick={() => setCat('')}>Hammasi</button>
            {Object.entries(CAT).map(([k, [n, ic]]) => (
              <button key={k} className={'chip' + (cat === k ? ' on' : '')} onClick={() => setCat(k)}>
                <Ic n={ic} size={16} /> {n}
              </button>
            ))}
          </div>
          {items.length === 0 && <div className="m">E'lonlar yo'q</div>}
          {items.map((x) => card(x))}
        </>
      )}

      {tab === 'add' && (
        <div className="card">
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {Object.entries(CAT).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <input placeholder="Sarlavha" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <textarea placeholder="Tavsif" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <input type="number" inputMode="numeric" placeholder="Narx (so'm)" value={f.price_uzs}
            onChange={(e) => setF({ ...f, price_uzs: e.target.value })} />
          <input placeholder="Level (ixtiyoriy)" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} />
          <input placeholder="X-kostyum soni (ixtiyoriy)" value={f.xsuit_count}
            onChange={(e) => setF({ ...f, xsuit_count: e.target.value })} />
          <div className="thumbs">
            {f.shots.map((s) => (
              <div className="thumb" key={s}>
                <img src={s} alt="" />
                <button onClick={() => setF({ ...f, shots: f.shots.filter((x) => x !== s) })}>×</button>
              </div>
            ))}
          </div>
          {f.shots.length < MAX_SHOTS && (
            <label className="btn2" style={{ marginBottom: 10 }}>
              <Ic n="plus" size={16} /> {up ? 'Yuklanmoqda...' : `Rasm qo'shish (${f.shots.length}/${MAX_SHOTS})`}
              <input type="file" accept="image/*" multiple onChange={pick} disabled={up} />
            </label>
          )}
          <button className="btn" disabled={up} onClick={submit}>Yuborish</button>
        </div>
      )}

      {tab === 'mine' && (
        <>
          {mine.length === 0 && <div className="m">E'lonlaringiz yo'q</div>}
          {mine.map((x) => card(x, true))}
        </>
      )}

      {zoom && (
        <div className="modal zoom" onClick={() => setZoom('')}><img src={zoom} alt="" /></div>
      )}
      <Dialog dlg={dlg} close={() => setDlg(null)} />
    </Shell>
  );
}
