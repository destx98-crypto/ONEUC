import { NextResponse } from 'next/server';
import { verifyInitData } from '../../../lib/telegram';
import { supabase } from '../../../lib/supabase';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    console.error('AUTH_ERROR bad_request');
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const tgUser = verifyInitData(body.initData, process.env.BOT_TOKEN);
  if (!tgUser) {
    console.error('AUTH_ERROR unauthorized: initData tekshiruvdan o\'tmadi');
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('users')
    .upsert(
      {
        telegram_id: tgUser.id,
        username: tgUser.username ?? null,
        first_name: tgUser.first_name ?? null,
      },
      { onConflict: 'telegram_id' }
    )
    .select('id, first_name, role, is_blocked')
    .single();

  if (error) {
    console.error('SUPABASE_ERROR', error.message, error.code);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  if (data.is_blocked) {
    return NextResponse.json({ error: 'blocked' }, { status: 403 });
  }

  return NextResponse.json({ user: data });
}
