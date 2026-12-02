'use client';
import { useEffect, useState, useCallback } from 'react';

const call = async (path, method = 'GET', body) => {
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

export default function Chat({ dealId }) {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState('');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await call('/api/deals/messages?deal_id=' + dealId);
      setItems(r.items);
      setMe(r.me);
      setErr('');
    } catch (e) { setErr(e.message); }
  }, [dealId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    try {
      await call('/api/deals/messages', 'POST', { deal_id: dealId, body: t });
      setText('');
      await load();
    } catch (e) { setErr(e.message); }
  };

  const who = (m) =>
    m.sender_id === me ? 'Siz' : m.sender?.role === 'admin' ? 'Admin' : m.sender?.first_name || '...';

  return (
    <div style={{ background: '#111', borderRadius: 10, padding: 10, marginTop: 10 }}>
      <div style={{ maxHeight: 260, overflowY: 'auto' }}>
        {items.length === 0 && <div style={{ opacity: 0.6, fontSize: 13 }}>Xabarlar yo'q</div>}
        {items.map((m) => (
          <div key={m.id} style={{ marginBottom: 8, textAlign: m.sender_id === me ? 'right' : 'left' }}>
            <div style={{ fontSize: 11, opacity: 0.6 }}>{who(m)}</div>
            <div style={{
              display: 'inline-block', padding: '6px 10px', borderRadius: 10, fontSize: 14,
              background: m.sender_id === me ? '#f5a623' : '#2a2a2c',
              color: m.sender_id === me ? '#000' : '#fff', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            }}>{m.body}</div>
          </div>
        ))}
      </div>
      {err && <div style={{ color: '#ff6b6b', fontSize: 13 }}>{err}</div>}
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Xabar yozing"
          style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #333', background: '#1c1c1e', color: '#fff' }}
        />
        <button
          onClick={send}
          style={{ padding: '10px 14px', borderRadius: 8, border: 0, background: '#f5a623', color: '#000', fontWeight: 700 }}
        >Yuborish</button>
      </div>
    </div>
  );
}
