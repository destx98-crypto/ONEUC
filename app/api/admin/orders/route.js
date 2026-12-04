import { NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { requireUser } from '../../../../lib/auth';
import { sendMessage } from '../../../../lib/bot';
import { ORDER_TOKEN_STEP } from '../../../../lib/config';

const TEXT = {
  paid: "To'lovingiz qabul qilindi. UC tez orada yetkaziladi.",
  delivered: 'UC hisobingizga yetkazildi. Rahmat!',
  cancelled: "Buyurtmangiz bekor qilindi. Savol bo'lsa adminga yozing.",
};

export async function GET(req) {
  const { res } = await requireUser(req, { admin: true });
  if (res) return res;

  const { data } = await supabase
    .from('orders')
    .select('id, pubg_id, amount_uzs, status, created_at, users(first_name, username), uc_packages(uc_amount)')
    .order('created_at', { ascending: false })
    .limit(50);

  return NextResponse.json({ orders: data ?? [] });
}

export async function POST(req) {
  const { user, res } = await requireUser(req, { admin: true });
  if (res) return res;

  const body = await req.json().catch(() => ({}));
  if (!TEXT[body.status]) return NextResponse.json({ error: 'bad_status' }, { status: 400 });

  const { data: order } = await supabase
    .from('orders')
    .select('id, status, user_id, amount_uzs, users(telegram_id)')
    .eq('id', body.id)
    .single();
  if (!order) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (['delivered', 'cancelled'].includes(order.status)) {
    return NextResponse.json({ error: 'final' }, { status: 409 });
  }

  const { error } = await supabase.from('orders').update({ status: body.status }).eq('id', order.id);
  if (error) return NextResponse.json({ error: 'server_error' }, { status: 500 });

  // Yetkazilgan buyurtma uchun token (bir buyurtmaga bir marta)
  let bonus = 0;
  if (body.status === 'delivered') {
    bonus = Math.floor(Number(order.amount_uzs) / ORDER_TOKEN_STEP);
    if (bonus > 0) {
      const { error: le } = await supabase.from('token_ledger').insert({
        user_id: order.user_id, amount: bonus, reason: 'order', ref_id: order.id,
      });
      if (le) bonus = 0;
    }
  }

  await supabase.from('audit_log').insert({
    actor_id: user.id,
    action: 'order_status',
    entity: 'order',
    entity_id: order.id,
    data: { from: order.status, to: body.status, tokens: bonus },
  });

  if (order.users?.telegram_id) {
    await sendMessage(
      order.users.telegram_id,
      TEXT[body.status] + (bonus ? ` +${bonus} ONEUC token berildi (keys ochish uchun).` : '')
    );
  }

  return NextResponse.json({ ok: true });
}
