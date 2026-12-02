'use client';
import Link from 'next/link';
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
    if (!confirm("E'lon olib tashl
