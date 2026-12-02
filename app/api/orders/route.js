import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';
import { requireUser } from '../../../lib/auth';
import { sendMessage } from '../../../lib/bot';

export async function GET(req) {
  const { user, res } = await requireUser(req);
  if (res) return res;

  const { data } = await supabase
    .from('orders')
    .select('id, pubg_id, amount_uzs, status, created_at, uc_packages(uc_amount)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  return NextResponse.json({ orders: data ?? [] });
}

export async function POST(req) {
  const { user, res } = await requireUser(req);
  if (res) return res;

  const body = await req.json().catch(() => ({}));
  const pubgId = String(body.pubg_id ?? '').trim();
  if (!/^\d{5,15}$/.test(pubgId)) {
    return NextResponse.json({ error: 'bad_pubg_id' }, { status: 400 });
  }

  const { data: pkg } = await supabase
    .from('uc_packages')
    .select('id, uc_amount, price_uzs')
    .eq('id', Number(body.package_id))
    .eq('is_active', true)
    .single();
  if (!pkg) return NextResponse.json({ error: 'bad_package' }, { status: 400 });

  const { count } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'pending');
  if ((count ?? 0) >= 3) return NextResponse.json({ error: 'too_many' }, { status: 429 });

  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      package_id: pkg.id,
      pubg_id: pubgId,
      amount_uzs: pkg.price_uzs,
    })
    .select('id')
    .single();
  if (error) {
    console.error('ORDER_ERROR', error.message);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }

  const { data: admins } = await supabase.from('users').select('telegram_id').eq('role', 'admin');
  await Promise.all(
    (admins ?? []).map((a) =>
      sendMessage(
        a.telegram_id,
        `Yangi buyurtma: ${pkg.uc_amount} UC, PUBG ID ${pubgId}, ${pkg.price_uzs} so'm. Xaridor: ${user.first_name ?? ''}`
      )
    )
  );

  return NextResponse.json({ order });
}
