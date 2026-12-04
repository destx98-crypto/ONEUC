const P = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  bag: 'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2',
  news: 'M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5z M8 9h7 M8 13h7 M8 17h4',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',
  market: 'M3 9l1.5-5h15L21 9 M4 9v11h16V9 M9 20v-6h6v6',
  deals: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
  admin: 'M4 7h10 M18 7h2 M4 17h2 M10 17h10 M14 5v4 M6 15v4',
  back: 'M15 5l-7 7 7 7',
  plus: 'M12 5v14 M5 12h14',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
  shirt: 'M8 3l-5 3 2 4 3-1v11h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z',
  spark: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
  flake: 'M12 2v20 M4.5 7l15 10 M19.5 7l-15 10 M9 4l3 2 3-2 M9 20l3-2 3 2',
  gift: 'M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7c-2-4-6-3-5 0 M12 7c2-4 6-3 5 0',
  token: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2z',
  bomb: 'M11 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15 8l3-3 M18 3v2 M21 5h-2 M20 3l-1.5 1.5',
  share: 'M4 12v7h16v-7 M12 3v12 M8 7l4-4 4 4',
  copy: 'M9 9h10v10H9z M5 15V5h10',
};

export default function Ic({ n, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n] || P.spark} />
    </svg>
  );
}
