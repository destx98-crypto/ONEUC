import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';

const posInt = (v) => Number.isInteger(v) && v > 0;

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const { data, error } = await supabase
    .from('uc_packages').select('*').order('sort').order('uc_amount');
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function POST(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  const uc = Number(b.uc_amount), price = Number(b.price_uzs), sort = Number(b.sort || 0);
  if (!posInt(uc) || !posInt(price) || !Number.isInteger(sort))
    return NextResponse.json({ error: "Noto'g'ri qiymat" }, { status: 400 });
  const { data, error } = await supabase
    .from('uc_packages').insert({ uc_amount: uc, price_uzs: price, sort }).select().single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'package_create', entity: 'uc_packages', entity_id: String(data.id),
  });
  return NextResponse.json({ item: data });
}

export async function PATCH(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!Number.isInteger(Number(b.id)))
    return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  const o = {};
  if (b.uc_amount !== undefined) {
    if (!posInt(Number(b.uc_amount))) return NextResponse.json({ error: 'UC' }, { status: 400 });
    o.uc_amount = Number(b.uc_amount);
  }
  if (b.price_uzs !== undefined) {
    if (!posInt(Number(b.price_uzs))) return NextResponse.json({ error: 'Narx' }, { status: 400 });
    o.price_uzs = Number(b.price_uzs);
  }
  if (b.sort !== undefined) {
    if (!Number.isInteger(Number(b.sort))) return NextResponse.json({ error: 'Tartib' }, { status: 400 });
    o.sort = Number(b.sort);
  }
  if (b.is_active !== undefined) o.is_active = !!b.is_active;
  if (!Object.keys(o).length) return NextResponse.json({ error: "bo'sh" }, { status: 400 });
  const { data, error } = await supabase
    .from('uc_packages').update(o).eq('id', Number(b.id)).select().single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'package_update', entity: 'uc_packages', entity_id: String(b.id), data: o,
  });
  return NextResponse.json({ item: data });
}
