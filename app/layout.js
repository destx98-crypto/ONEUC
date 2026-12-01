import Script from 'next/script';

export const metadata = { title: 'ONEUC' };

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body
        style={{
          margin: 0,
          background: '#0A0C09',
          color: '#EDEFE6',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
