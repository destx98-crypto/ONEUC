import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';
import { notifyUser } from '../../../../lib/notify';

const STATUSES = ['pending', 'delivered', 'rejected'];
const LABEL = { uc60: '60 UC', rp: 'Royale Pass' };

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const st = new URL(req.url).searchParams.get('status') || 'pending';
  if (!STATUSES.includes(st)) return NextResponse.json({ error: 'status' }, { status: 400 });
  const { data, error } = await supabase
    .from('case_openings')
    .select('id,prize,status,pubg_id,created_at,user:users(first_name,username,telegram_id)')
    .eq('status', st)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function PATCH(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!['delivered', 'rejected'].includes(b.action))
    return NextResponse.json({ error: 'action' }, { status: 400 });

  const { data: p } = await supabase
    .from('case_openings').select('id,user_id,prize,pubg_id,status').eq('id', b.id).maybeSingle();
  if (!p || p.status !== 'pending') return NextResponse.json({ error: 'Holat mos emas' }, { status: 409 });
  if (b.action === 'delivered' && !p.pubg_id)
    return NextResponse.json({ error: 'PUBG ID hali kiritilmagan' }, { status: 400 });

  const { data: upd, error } = await supabase
    .from('case_openings').update({ status: b.action })
    .eq('id', p.id).eq('status', 'pending').select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!upd) return NextResponse.json({ error: 'Holat mos emas' }, { status: 409 });

  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'prize_' + b.action, entity: 'case_openings', entity_id: p.id,
    data: { prize: p.prize, pubg_id: p.pubg_id },
  });
  await notifyUser(
    p.user_id,
    b.action === 'delivered'
      ? `Sovrin yetkazildi: ${LABEL[p.prize]}. Rahmat!`
      : `Sovrin bekor qilindi (${LABEL[p.prize]}). Savol bo'lsa adminga yozing.`
  );
  return NextResponse.json({ ok: true });
}
