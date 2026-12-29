import { NextResponse } from 'next/server';
import { requireProfile } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';
import { payBill, getSnapshot } from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 80);
  const amount = Math.round(Number(b.amount));
  const due_day = Math.round(Number(b.due_day));
  const kind = b.kind === 'bill' ? 'bill' : 'credit';
  const reserve_mode = ['cycle', 'split', 'always'].includes(b.reserve_mode) ? b.reserve_mode : 'cycle';

  if (!title) return NextResponse.json({ error: 'Nom kiriting' }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: "Summa noto'g'ri" }, { status: 400 });
  if (!Number.isInteger(due_day) || due_day < 1 || due_day > 31) {
    return NextResponse.json({ error: "Kun 1-31 oralig'ida bo'lsin" }, { status: 400 });
  }

  const { error } = await supabase.from('budget_bills').insert({
    profile_id: profile.id,
    title,
    amount,
    due_day,
    kind,
    reserve_mode,
  });
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });

  return NextResponse.json(await getSnapshot(profile));
}

export async function PATCH(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    if (b.action === 'pay') {
      await payBill(profile, b.id, { customAmount: b.amount });
      return NextResponse.json(await getSnapshot(profile));
    }

    const patch = {};
    if (b.title !== undefined) {
      const t = String(b.title).trim().slice(0, 80);
      if (!t) return NextResponse.json({ error: 'Nom kiriting' }, { status: 400 });
      patch.title = t;
    }
    if (b.amount !== undefined) {
      const amt = Math.round(Number(b.amount));
      if (!Number.isFinite(amt) || amt <= 0) return NextResponse.json({ error: "Summa noto'g'ri" }, { status: 400 });
      patch.amount = amt;
    }
    if (b.due_day !== undefined) {
      const dd = Math.round(Number(b.due_day));
      if (!Number.isInteger(dd) || dd < 1 || dd > 31) return NextResponse.json({ error: 'Kun 1-31' }, { status: 400 });
      patch.due_day = dd;
    }
    if (b.kind !== undefined && ['credit', 'bill'].includes(b.kind)) patch.kind = b.kind;
    if (b.reserve_mode !== undefined && ['cycle', 'split', 'always'].includes(b.reserve_mode)) {
      patch.reserve_mode = b.reserve_mode;
    }
    if (b.is_active !== undefined) patch.is_active = Boolean(b.is_active);
    if (b.last_paid_month !== undefined) patch.last_paid_month = b.last_paid_month || null;

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "O'zgarish yo'q" }, { status: 400 });
    }

    const { error } = await supabase
      .from('budget_bills')
      .update(patch)
      .eq('id', b.id)
      .eq('profile_id', profile.id);
    if (error) return NextResponse.json({ error: 'db' }, { status: 500 });

    return NextResponse.json(await getSnapshot(profile));
  } catch (e) {
    return NextResponse.json({ error: e?.message || 'db' }, { status: 400 });
  }
}

export async function DELETE(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  const { error } = await supabase
    .from('budget_bills')
    .delete()
    .eq('id', b.id)
    .eq('profile_id', profile.id);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });

  return NextResponse.json(await getSnapshot(profile));
}
