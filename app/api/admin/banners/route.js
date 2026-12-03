import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';

export async function GET(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const { data, error } = await supabase.from('banners').select('*').order('slot');
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function PATCH(req) {
  const a = await requireUser(req, { admin: true });
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  const id = Number(b.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  const { data: cur } = await supabase.from('banners').select('id,image_url').eq('id', id).maybeSingle();
  if (!cur) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });

  const o = { updated_at: new Date().toISOString() };
  if (b.image_url !== undefined) {
    const u = String(b.image_url).trim();
    if (!/^https:\/\//i.test(u) || u.length > 500)
      return NextResponse.json({ error: "Rasm havolasi noto'g'ri" }, { status: 400 });
    o.image_url = u;
  }
  if (b.link_url !== undefined) {
    const u = String(b.link_url).trim();
    if (u && (!/^https:\/\//i.test(u) || u.length > 300))
      return NextResponse.json({ error: 'Havola https:// bilan boshlansin' }, { status: 400 });
    o.link_url = u || null;
  }
  if (b.is_active !== undefined) o.is_active = !!b.is_active;

  const img = 'image_url' in o ? o.image_url : cur.image_url;
  if (o.is_active === true && !img)
    return NextResponse.json({ error: 'Faollashtirish uchun avval rasm yuklang' }, { status: 400 });

  const { data, error } = await supabase.from('banners').update(o).eq('id', id).select().single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  await supabase.from('audit_log').insert({
    actor_id: a.user.id, action: 'banner_update', entity: 'banners', entity_id: String(id), data: o,
  });
  return NextResponse.json({ item: data });
}
