import { NextResponse } from 'next/server';

export async function POST(req) {
  if (req.headers.get('x-telegram-bot-api-secret-token') !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = await req.json();
  const msg = update.message;

  if (msg?.text?.startsWith('/start')) {
    await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: msg.chat.id,
        text: "ONEUC ga xush kelibsiz! Do'kon va bozorni ochish uchun tugmani bosing.",
        reply_markup: {
          inline_keyboard: [[{ text: 'Ochish', web_app: { url: process.env.APP_URL } }]],
        },
      }),
    });
  }

  return NextResponse.json({ ok: true });
}
