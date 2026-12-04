import { NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import { requireUser } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';
import { notifyAdmins } from '../../../lib/notify';
import { CASE_COST, REF_TOKENS, MINIAPP_SHORT, RP_PM, UC_PM } from '../../../lib/config';

const balance = async (uid) => {
  const { data } = await supabase.rpc('token_balance', { p_user: uid });
  return Number(data) || 0;
};

const roll = () => {
  const n = randomInt(0, 1000);
  if (n < RP_PM) return 'rp';
  if (n < RP_PM + UC_PM) return 'uc60';
  return 'bomb';
};

export async function GET(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const uid = a.user.id;
  const [bal, refs, hist, opens] = await Promise.all([
    balance(uid),
    supabase.from('users').select('id', { count: 'exact', head: true }).eq('referred_by', uid),
    supabase.from('token_ledger').select('id,amount,reason,created_at')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(15),
    supabase.from('case_openings').select('id,prize,status,pubg_id,created_at')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(10),
  ]);
  const bot = (process.env.BOT_USERNAME || '').replace(/^@/, '');
  return NextResponse.json({
    balance: bal,
    case_cost: CASE_COST,
    ref_tokens: REF_TOKENS,
    referrals: refs.count ?? 0,
    invite_link: bot ? `https://t.me/${bot}/${MINIAPP_SHORT}?startapp=ref_${a.user.telegram_id}` : null,
    history: hist.data ?? [],
    openings: opens.data ?? [],
    odds: { uc60: UC_PM / 10, rp: RP_PM / 10 },
  });
}

// Keys ochish: tasodif faqat serverda, token yechish atomik
export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;

  const prize = roll();
  const { data, error } = await supabase.rpc('open_case', {
    p_user: a.user.id, p_cost: CASE_COST, p_prize: prize,
  });
  if (error) {
    if (/not_enough_tokens/.test(error.message))
      return NextResponse.json({ error: 'Token yetarli emas' }, { status: 400 });
    console.error('OPEN_CASE_ERROR', error.message);
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }

  if (prize !== 'bomb') {
    await notifyAdmins(
      `Keysdan yutuq: ${prize === 'rp' ? 'Royale Pass' : '60 UC'} (${a.user.first_name || ''}). Admin, Sovrinlar bo'limini oching.`
    );
  }
  return NextResponse.json({ id: data, prize, balance: await balance(a.user.id) });
}
