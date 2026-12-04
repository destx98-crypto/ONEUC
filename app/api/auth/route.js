import { NextResponse } from 'next/server';
import { verifyInitData } from '../../../lib/telegram';
import { supabase } from '../../../lib/supabase';
import { notifyUser } from '../../../lib/notify';
import { REF_TOKENS, REF_DAILY_CAP } from '../../../lib/config';

const SEL = 'id, first_name, role, is_blocked';

async function creditReferral(referrerId, newUserId, name) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await supabase
    .from('token_ledger').select('id', { count: 'exact', head: true })
    .eq('user_id', referrerId).eq('reason', 'referral').gte('created_at', since);
  if ((count ?? 0) >= REF_DAILY_CAP) return;
  const { error } = await supabase.from('token_ledger').insert({
    user_id: referrerId, amount: REF_TOKENS, reason: 'referral', ref_id: newUserId,
  });
  if (!error) await notifyUser(referrerId, `Do'stingiz ${name || ''} qo'shildi: +${REF_TOKENS} ONEUC token.`);
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const tgUser = verifyInitData(body.initData, process.env.BOT_TOKEN);
  if (!tgUser) {
    console.error("AUTH_ERROR unauthorized: initData tekshiruvdan o'tmadi");
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const startParam = new URLSearchParams(body.initData).get('start_param') || '';
  const profile = { username: tgUser.username ?? null, first_name: tgUser.first_name ?? null };

  const { data: ex } = await supabase.from('users').select('id').eq('telegram_id', tgUser.id).maybeSingle();
  let user;

  if (ex) {
    const { data, error } = await supabase.from('users').update(profile).eq('id', ex.id).select(SEL).single();
    if (error) {
      console.error('SUPABASE_ERROR', error.message, error.code);
      return NextResponse.json({ error: 'server_error' }, { status: 500 });
    }
    user = data;
  } else {
    // Yangi foydalanuvchi: taklif havolasini tekshiramiz
    let referrer = null;
    const m = /^ref_(\d{1,15})$/.exec(startParam);
    if (m && Number(m[1]) !== tgUser.id) {
      const { data: r } = await supabase
        .from('users').select('id,is_blocked').eq('telegram_id', Number(m[1])).maybeSingle();
      if (r && !r.is_blocked) referrer = r;
    }

    const { data, error } = await supabase
      .from('users')
      .insert({ telegram_id: tgUser.id, ...profile, referred_by: referrer ? referrer.id : null })
      .select(SEL).single();

    if (error) {
      if (error.code === '23505') {
        const { data: again } = await supabase.from('users').select(SEL).eq('telegram_id', tgUser.id).single();
        user = again;
      } else {
        console.error('SUPABASE_ERROR', error.message, error.code);
        return NextResponse.json({ error: 'server_error' }, { status: 500 });
      }
    } else {
      user = data;
      if (referrer) await creditReferral(referrer.id, user.id, user.first_name);
    }
  }

  if (!user) return NextResponse.json({ error: 'server_error' }, { status: 500 });
  if (user.is_blocked) return NextResponse.json({ error: 'blocked' }, { status: 403 });
  return NextResponse.json({ user });
}
