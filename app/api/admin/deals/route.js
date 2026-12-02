import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';

const STATUSES = ['awaiting_payment', 'paid', 'delivered', 'confirmed', 'disputed', 'released', 'refunded', 'cancelled'];
const SEL =
  'id,listing_id,amount_uzs,commission_uzs,status,review_deadline,created_at,' +
  'listing:listings(title),' +
  'buyer:users!escrow_deals_buyer_id_fkey(first_name,username,telegram_id),' +
  'seller:users!escrow_deals_seller_id_fkey(first_name,username,telegram_id),' +
  'disputes(reason,status)';

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const st = new URL(req.url).searchParams.get('status') || 'awaiting_payment';
  if (!STATUSES.includes(st)) return NextResponse.json({ error: 'status' }, { status: 400 });
  const { data, error } = await supabase
    .from('escrow_deals').select(SEL).eq('status', st)
    .order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function PATCH(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  const rules = {
    paid: { from: ['awaiting_payment'], to: 'paid', listing: null },
    cancel: { from: ['awaiting_payment'], to: 'cancelled', listing: 'active' },
    release: { from: ['delivered', 'confirmed', 'disputed'], to: 'released', listing: 'sold' },
    refund: { from: ['paid', 'delivered', 'disputed'], to: 'refunded', listing: 'removed' },
  };
  const r = rules[b.action];
  if (!r) return NextResponse.json({ error: 'action' }, { status: 400 });

  const { data: d, error } = await supabase
    .from('escrow_deals').update({ status: r.to })
    .eq('id', b.id).in('status', r.from)
    .select('id,listing_id,amount_uzs,commission_uzs').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!d) return NextResponse.json({ error: 'Holat mos emas' }, { status: 409 });

  if (r.listing) {
    await supabase.from('listings').update({ status: r.listing }).eq('id', d.listing_id);
  }
  if (b.action === 'release' || b.action === 'refund') {
    await supabase.from('disputes').update({
      status: 'resolved', resolution: b.action, resolved_by: a.user.id, resolved_at: new Date().toISOString(),
    }).eq('deal_id', d.id).eq('status', 'open');
  }
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'deal_' + b.action, entity: 'escrow_deals', entity_id: d.id,
    data: { amount: d.amount_uzs, commission: d.commission_uzs },
  });
  return NextResponse.json({ ok: true });
}
