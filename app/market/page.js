'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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

const toJpeg = async (file) => {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sc);
  c.height = Math.round(bmp.height * sc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("Rasm o'qilmadi"))), 'image/jpeg', 0.8)
  );
};

const uploadImage = async (file) => {
  const blob = await toJpeg(file);
  const fd = new FormData();
  fd.append('file', blob, 'a.jpg');
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'x-init-data': window.Telegram?.WebApp?.initData || '' },
    body: fd,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Yuklanmadi');
  return j.url;
};

const CAT = { account: 'Akkaunt', xsuit: 'X-kostyum', skin: 'Skin' };
const ST = { pending: 'Tekshirilmoqda', active: 'Faol', rejected: 'Rad etilgan', reserved: 'Band', sold: 'Sotilgan' };
const box = { background: '#1c1c1e', borderRadius: 12, padding: 12, marginBottom: 10 };
const inp = { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #333', background: '#111', color: '#fff', marginBottom: 8, boxSizing: 'border-box' };
const btn = { padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700 };
const fmt = (n) => Number(n).toLocaleString('ru-RU') + " so'm";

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

  const removeOwn = async (id) => {
    if (!confirm("E'lon olib tashlansinmi?")) return;
    try { await api('/api/listings', 'PATCH', { id }); await load(); } catch (e) { setMsg(e.message); }
  };

  const buy = async (x) => {
    if (!confirm(`"${x.title}" ni ${fmt(x.price_uzs)} ga sotib olasizmi?`)) return;
    try {
      await api('/api/deals', 'POST', { listing_id: x.id });
      router.push('/deals');
    } catch (e) { setMsg(e.message); await load(); }
  };

  const Card = ({ x, own }) => (
    <div style={box}>
      {x.screenshots?.length > 0 && (
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 8 }}>
          {x.screenshots.map((s) => (
            <img key={s} src={s} alt="" style={{ height: 160, borderRadius: 8, flex: '0 0 auto' }} />
          ))}
        </div>
      )}
      <div style={{ opacity: 0.7, fontSize: 12 }}>{CAT[x.category]}{own ? ' · ' + (ST[x.status] || x.status) : ''}</div>
      <b>{x.title}</b>
      {x.description && <div style={{ fontSize: 14, margin: '6px 0', opacity: 0.85 }}>{x.description}</div>}
      <div style={{ fontSize: 13, opacity: 0.8 }}>
        {x.details?.level && <span>Level: {x.details.level} </span>}
        {x.details?.xsuit_count && <span>X-kostyum: {x.details.xsuit_count}</span>}
      </div>
      <div style={{ color: '#f5a623', fontWeight: 700, margin: '8px 0' }}>{fmt(x.price_uzs)}</div>
      {own ? (
        ['pending', 'active', 'rejected'].includes(x.status) && (
          <button style={{ ...btn, background: '#ff6b6b' }} onClick={() => removeOwn(x.id)}>Olib tashlash</button>
        )
      ) : (
        <button style={btn} onClick={() => buy(x)}>Sotib olish</button>
      )}
    </div>
  );

  return (
    <div style={{ padding: 12, color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
        <Link href="/" style={{ color: '#f5a623' }}>← Bosh sahifa</Link>
        <Link href="/deals" style={{ color: '#f5a623' }}>Bitimlarim</Link>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {[['list', 'Bozor'], ['add', 'Sotish'], ['mine', 'Meniki']].map(([k, n]) => (
          <button key={k} style={{ ...btn, opacity: tab === k ? 1 : 0.5 }} onClick={() => setTab(k)}>{n}</button>
        ))}
      </div>
      {msg && <div style={{ ...box, color: '#ff6b6b' }}>{msg}</div>}
      {ok && <div style={{ ...box, color: '#6bff95' }}>{ok}</div>}

      {tab === 'list' && (
        <>
          <select style={inp} value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Hammasi</option>
            {Object.entries(CAT).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          {items.length === 0 && <div style={{ opacity: 0.6 }}>E'lonlar yo'q</div>}
          {items.map((x) => <Card key={x.id} x={x} />)}
        </>
      )}

      {tab === 'add' && (
        <div style={box}>
          <select style={inp} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {Object.entries(CAT).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <input style={inp} placeholder="Sarlavha" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <textarea style={{ ...inp, minHeight: 80 }} placeholder="Tavsif" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <input style={inp} type="number" placeholder="Narx (so'm)" value={f.price_uzs} onChange={(e) => setF({ ...f, price_uzs: e.target.value })} />
          <input style={inp} placeholder="Level (ixtiyoriy)" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} />
          <input style={inp} placeholder="X-kostyum soni (ixtiyoriy)" value={f.xsuit_count} onChange={(e) => setF({ ...f, xsuit_count: e.target.value })} />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            {f.shots.map((s) => (
              <div key={s} style={{ position: 'relative' }}>
                <img src={s} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
                <button
                  onClick={() => setF({ ...f, shots: f.shots.filter((x) => x !== s) })}
                  style={{ position: 'absolute', top: 2, right: 2, border: 0, borderRadius: 10, background: '#ff6b6b', color: '#fff', width: 22, height: 22 }}
                >×</button>
              </div>
            ))}
          </div>
          {f.shots.length < MAX_SHOTS && (
            <label style={{ ...btn, display: 'inline-block', background: '#333', color: '#fff', marginBottom: 8 }}>
              {up ? 'Yuklanmoqda...' : `Rasm qo'shish (${f.shots.length}/${MAX_SHOTS})`}
              <input type="file" accept="image/*" multiple onChange={pick} disabled={up} style={{ display: 'none' }} />
            </label>
          )}
          <div>
            <button style={btn} disabled={up} onClick={submit}>Yuborish</button>
          </div>
        </div>
      )}

      {tab === 'mine' && (
        <>
          {mine.length === 0 && <div style={{ opacity: 0.6 }}>E'lonlaringiz yo'q</div>}
          {mine.map((x) => <Card key={x.id} x={x} own />)}
        </>
      )}
    </div>
  );
}
