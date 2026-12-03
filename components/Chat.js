'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../lib/client';

export default function Chat({ dealId }) {
  const [items, setItems] = useState([]);
  const [me, setMe] = useState('');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const end = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await api('/api/deals/messages?deal_id=' + dealId);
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

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [items.length]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    try {
      await api('/api/deals/messages', 'POST', { deal_id: dealId, body: t });
      setText('');
      await load();
    } catch (e) { setErr(e.message); }
  };

  const who = (m) =>
    m.sender_id === me ? 'Siz' : m.sender?.role === 'admin' ? 'Admin' : m.sender?.first_name || '...';

  return (
    <div className="chat">
      <div className="msgs">
        {items.length === 0 && <div className="m">Xabarlar yo'q</div>}
        {items.map((m) => (
          <div key={m.id} className={'msg' + (m.sender_id === me ? ' me' : '')}>
            <div className="m" style={{ fontSize: 11 }}>{who(m)}</div>
            <div className="bub">{m.body}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      {err && <div className="m" style={{ color: '#FF8A80' }}>{err}</div>}
      <div className="chatrow">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Xabar yozing" />
        <button className="btn2 gold" onClick={send}>Yuborish</button>
      </div>
    </div>
  );
}
