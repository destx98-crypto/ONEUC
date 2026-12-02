import Script from 'next/script';
import './globals.css';

export const metadata = { title: 'ONEUC' };

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>{children}</body>
    </html>
  );
}
