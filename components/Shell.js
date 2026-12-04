'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Ic from './Icons';

export default function Shell({ title, active, children }) {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    try { setAdmin(sessionStorage.getItem('oneuc_role') === 'admin'); } catch {}
  }, []);

  const items = [
    ['/', 'home', 'Bosh', 'home'],
    ['/market', 'market', 'Bozor', 'market'],
    ['/deals', 'deals', 'Bitimlar', 'deals'],
    ['/rewards', 'rewards', 'Bonus', 'gift'],
  ];
  if (admin) items.push(['/admin', 'admin', 'Admin', 'admin']);

  return (
    <div className="app">
      <div className="snow" />
      <div className="top">
        <Link href="/" className="back"><Ic n="back" size={18} /> Bosh sahifa</Link>
        <h1 className="title">{title}</h1>
      </div>
      {children}
      <nav className="nav">
        {items.map(([href, key, label, icon]) => (
          <Link key={key} href={href} className={active === key ? 'on' : ''}>
            <Ic n={icon} /><span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
