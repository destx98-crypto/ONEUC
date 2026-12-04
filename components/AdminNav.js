'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const L = [
  ['/admin', 'Sozlamalar'],
  ['/admin/listings', "E'lonlar"],
  ['/admin/deals', 'Bitimlar'],
  ['/admin/prizes', 'Sovrinlar'],
  ['/?tab=admin', 'UC buyurtmalar'],
];

export default function AdminNav() {
  const p = usePathname();
  return (
    <div className="chips">
      {L.map(([h, n]) => (
        <Link key={h} href={h} className={'chip' + (p === h ? ' on' : '')}>{n}</Link>
      ))}
    </div>
  );
}
