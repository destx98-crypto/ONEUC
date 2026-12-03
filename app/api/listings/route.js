import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';
import { notifyAdmins } from '../../../lib/notify';
import { expireStale } from '../../../lib/expire';

const CATS = ['account', 'xsuit', 'skin'];
const PUB = 'id,category,title,description,price_uzs,details,screenshots,created_at';
const DETAIL_KEYS = ['level', 'xsuit_count', 'rank', 'note'];
const IMG_BASE =
  (process.env.SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1/object/public/listings/';

export async function GET(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const u = new URL(req.url);
  const mine = u.searchParams.get('mine') === '1';
  const cat = u.searchParams.get('category');
  const offset = Math.max(0, parseInt(u.searchParams.get('offset')) || 0);

  if (!mine) await expireStale();

  let q = supabase
    .from('listings')
    .select(mine ? PUB + ',status' : PUB)
    .order('created_at', { ascending: false })
    .range(offset, offset + 29);
  if (mine) q = q.eq('seller_id', a.user.id).neq('status', 'removed');
  else {
    q = q.eq('status', 'active');
    if (CATS.includes(cat)) q = q.eq('category', cat);
  }
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}

export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  if (a.user.is_blocked) return NextResponse.json({ error: 'Bloklangansiz' }, { status: 403 });

  const { data: bl } = await supabase
    .from('blacklist').select('id').eq('telegram_id', a.user.telegram_id).limit(1);
  if (bl && bl.length) return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim();
  const description = String(b.description || '').trim().slice(0, 2000);
  const price = Number(b.price_uzs);
  if (!CATS.includes(b.category)) return NextResponse.json({ error: 'Kategoriya xato' }, { status: 400 });
  if (title.length < 3 || title.length > 100) return NextResponse.json({ error: 'Sarlavha 3-100 belgi' }, { status: 400 });
  if (!Number.isInteger(price) || price < 1000 || price > 100000000)
    return NextResponse.json({ error: 'Narx 1 000 - 100 000 000' }, { status: 400 });

  const details = {};
  const d = b.details && typeof b.details === 'object' ? b.details : {};
  for (const k of DETAIL_KEYS) {
    if (d[k] !== undefined && d[k] !== '') details[k] = String(d[k]).trim().slice(0, 200);
  }

  // Faqat o'z Storage'imizdagi rasmlar qabul qilinadi
  const shots = Array.isArray(b.screenshots) ? b.screenshots : [];
  const screenshots = shots
    .map((s) => String(s).trim())
    .filter((s) => s.startsWith(IMG_BASE) && s.length <= 500)
    .slice(0, 5);

  const { count } = await supabase
    .from('listings').select('id', { count: 'exact', head: true })
    .eq('seller_id', a.user.id).eq('status', 'pending');
  if (count >= 5) return NextResponse.json({ error: "Kutilayotgan e'lonlar ko'p (max 5)" }, { status: 429 });

  const { data, error } = await supabase
    .from('listings')
    .insert({ seller_id: a.user.id, category: b.category, title, description, price_uzs: price, details, screenshots })
    .select('id,status').single();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });

  await notifyAdmins(`Yangi e'lon tekshiruvga: ${title}, ${price.toLocaleString('ru-RU')} so'm`);
  return NextResponse.json({ item: data });
}

// Sotuvchi o'z e'lonini ro'yxatdan olib tashlaydi (o'chirmaydi, status = removed)
export async function PATCH(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  const { data, error } = await supabase
    .from('listings').update({ status: 'removed' })
    .eq('id', b.id).eq('seller_id', a.user.id)
    .in('status', ['pending', 'active', 'rejected', 'sold'])
    .select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Olib bo'lmaydi" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
