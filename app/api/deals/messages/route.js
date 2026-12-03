import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';
import { notifyUser } from '../../../../lib/notify';

async function access(a, dealId) {
  const { data: d } = await supabase
    .from('escrow_deals').select('id,buyer_id,seller_id,status').eq('id', dealId).maybeSingle();
  if (!d) return null;
  const ok = a.user.role === 'admin' || d.buyer_id === a.user.id || d.seller_id === a.user.id;
  return ok ? d : null;
}

export async function GET(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const dealId = new URL(req.url).searchParams.get('deal_id');
  if (!dealId) return NextResponse.json({ error: 'deal_id kerak' }, { status: 400 });
  const d = await access(a, dealId);
  if (!d) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  const { data, error } = await supabase
    .from('messages')
    .select('id,sender_id,body,created_at,sender:users(first_name,role)')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data, me: a.user.id });
}

export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  if (a.user.is_blocked) return NextResponse.json({ error: 'Bloklangansiz' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const body = String(b.body || '').trim().slice(0, 2000);
  if (!b.deal_id || !body) return NextResponse.json({ error: "Xabar bo'sh" }, { status: 400 });
  const d = await access(a, b.deal_id);
  if (!d) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  if (['released', 'refunded', 'cancelled'].includes(d.status))
    return NextResponse.json({ error: 'Bitim yopilgan' }, { status: 409 });
  const { error } = await supabase
    .from('messages').insert({ deal_id: d.id, sender_id: a.user.id, body });
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });

  // Faqat umumiy xabar yuboriladi, chat matni Telegram botga chiqmaydi
  const to = [d.buyer_id, d.seller_id].filter((x) => x !== a.user.id);
  await Promise.all(to.map((u) => notifyUser(u, `Bitimda yangi xabar (${d.id.slice(0, 8)}). Mini App → Bitimlar.`)));
  return NextResponse.json({ ok: true });
}
