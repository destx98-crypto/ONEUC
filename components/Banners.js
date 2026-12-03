'use client';
import { useEffect, useState } from 'react';
import { openLink } from '../lib/client';

export default function Banners({ items }) {
  const [i, setI] = useState(0);
  const n = items.length;

  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 2000);
    return () => clearInterval(t);
  }, [n]);

  if (!n) return null;
  const cur = i % n;

  return (
    <div className="banner">
      {items.map((b, k) => {
        const cls = 'slide' + (k === cur ? ' on' : '');
        return b.link_url ? (
          <button key={b.id} className={cls} onClick={() => openLink(b.link_url)} tabIndex={k === cur ? 0 : -1}>
            <img src={b.image_url} alt="" />
          </button>
        ) : (
          <div key={b.id} className={cls}>
            <img src={b.image_url} alt="" />
          </div>
        );
      })}
      <div className="shine" />
      {n > 1 && (
        <div className="dots">
          {items.map((b, k) => <i key={b.id} className={k === cur ? 'on' : ''} />)}
        </div>
      )}
    </div>
  );
}
