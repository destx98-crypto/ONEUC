import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export const runtime = 'nodejs';

export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  if (a.user.is_blocked) return NextResponse.json({ error: 'Bloklangansiz' }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const file = form && form.get('file');
  if (!file || typeof file === 'string')
    return NextResponse.json({ error: "Fayl yo'q" }, { status: 400 });
  if (file.size > 1500000)
    return NextResponse.json({ error: 'Rasm katta (max 1.5 MB)' }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff))
    return NextResponse.json({ error: 'Faqat JPEG rasm' }, { status: 400 });

  const rand = Math.random().toString(36).slice(2, 10);
  const path = `${a.user.id}/${Date.now()}-${rand}.jpg`;
  const { error } = await supabase.storage
    .from('listings')
    .upload(path, buf, { contentType: 'image/jpeg', upsert: false });
  if (error) return NextResponse.json({ error: 'Yuklanmadi' }, { status: 500 });

  const { data } = supabase.storage.from('listings').getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
