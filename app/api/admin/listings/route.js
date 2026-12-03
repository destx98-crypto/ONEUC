import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';
import { notifyUser } from '../../../../lib/notify';

const STATUSES = ['pending', 'active', 'rejected', 'removed', 'reserved', 'sold'];

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const st = new URL(req.url).searchParams.get('status') || 'pending';
  if (!STATUSES.includes(st)) return NextResponse.json({ error: 'status' }, { status: 400 });
  const { data, error } = await supabase
    .from('listings')
    .select('*, seller:users!listings_seller_id_fkey(first_name, username, telegram_id)')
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
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  const map = {
    approve: { to: 'active', from: ['pending'] },
    reject: { to: 'rejected', from: ['pending'] },
    remove: { to: 'removed', from: ['pending', 'active', 'rejected', 'sold'] },
  };
  const m = map[b.action];
  if (!m) return NextResponse.json({ error: 'action' }, { status: 400 });

  const { data, error } = await supabase
    .from('listings').update({ status: m.to })
    .eq('id', b.id).in('status', m.from)
    .select('id,seller_id,title').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Holat mos emas' }, { status: 409 });

  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'listing_' + b.action, entity: 'listings', entity_id: b.id,
    data: b.reason ? { reason: String(b.reason).slice(0, 300) } : null,
  });

  if (b.action === 'approve') await notifyUser(data.seller_id, `E'loningiz tasdiqlandi: ${data.title}`);
  if (b.action === 'reject') {
    const why = b.reason ? ' Sabab: ' + String(b.reason).slice(0, 200) : '';
    await notifyUser(data.seller_id, `E'loningiz rad etildi: ${data.title}.${why}`);
  }
  return NextResponse.json({ ok: true });
}

// Butunlay o'chirish: faqat bitimi yo'q e'lon
export async function DELETE(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  const { count } = await supabase
    .from('escrow_deals').select('id', { count: 'exact', head: true }).eq('listing_id', b.id);
  if (count > 0)
    return NextResponse.json({ error: "Bitimi bor e'lonni o'chirib bo'lmaydi. Faqat olib tashlash mumkin" }, { status: 409 });
  const { error } = await supabase.from('listings').delete().eq('id', b.id);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'listing_delete', entity: 'listings', entity_id: b.id,
  });
  return NextResponse.json({ ok: true });
}
