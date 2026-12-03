import Script from 'next/script';
import './globals.css';
import TgInit from '../components/TgInit';

export const metadata = { title: 'ONEUC' };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#06101C' };

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>
        <TgInit />
        {children}
      </body>
    </html>
  );
}
