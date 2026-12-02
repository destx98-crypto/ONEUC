import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';

const clean = (b) => {
  const o = {};
  if (b.title !== undefined) {
    const t = String(b.title).trim();
    if (!t || t.length > 200) return { err: 'Sarlavha 1-200 belgi' };
    o.title = t;
  }
  if (b.body !== undefined) o.body = String(b.body).slice(0, 5000);
  if (b.image_url !== undefined) {
    const u = String(b.image_url).trim();
    if (u && !u.startsWith('https://')) return { err: "Rasm https:// bo'lsin" };
    o.image_url = u || null;
  }
  if (b.is_published !== undefined) o.is_published = !!b.is_published;
  return { o };
};

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const { data, error } = await supabase
    .from('news').select('*')
    .order('published_at', { ascending: false, nullsFirst: true })
    .limit(100);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function POST(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!b.title) return NextResponse.json({ error: 'Sarlavha kerak' }, { status: 400 });
  const { o, err } = clean(b);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  o.published_at = o.is_published ? new Date().toISOString() : null;
  const { data, error } = await supabase.from('news').insert(o).select().single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'news_create', entity: 'news', entity_id: data.id,
  });
  return NextResponse.json({ item: data });
}

export async function PATCH(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  const { o, err } = clean(b);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  if (o.is_published === true) o.published_at = new Date().toISOString();
  if (!Object.keys(o).length) return NextResponse.json({ error: "bo'sh" }, { status: 400 });
  const { data, error } = await supabase.from('news').update(o).eq('id', b.id).select().single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'news_update', entity: 'news', entity_id: b.id, data: o,
  });
  return NextResponse.json({ item: data });
}
