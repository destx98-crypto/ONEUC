import { NextResponse } from 'next/server';
import { verifyInitData } from './telegram';
import { supabase } from './supabase';

export async function requireUser(req, { admin = false } = {}) {
  const tg = verifyInitData(req.headers.get('x-init-data'), process.env.BOT_TOKEN);
  if (!tg) return { res: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };

  const { data: user } = await supabase
    .from('users')
    .select('id, telegram_id, first_name, role, is_blocked')
    .eq('telegram_id', tg.id)
    .single();

  if (!user) return { res: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  if (user.is_blocked) return { res: NextResponse.json({ error: 'blocked' }, { status: 403 }) };
  if (admin && user.role !== 'admin') {
    return { res: NextResponse.json({ error: 'forbidden' }, { status: 403 }) };
  }
  return { user };
}
