import Script from 'next/script';
import './globals.css';
import TgInit from '../components/TgInit';

export const metadata = {
  title: 'REJA — Oylik va byudjet rejasi',
  description: "Oylik va avansni reja bilan sarflash, 11-kun kreditini band qilish va tejash ilovasi",
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F4F6F3',
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>
        <TgInit />
        {children}
      </body>
    </html>
  );
}
