import { NextResponse } from 'next/server';
import { requireUser } from '../../../../lib/auth';
import { supabase } from '../../../../lib/supabase';
import { notifyAdmins } from '../../../../lib/notify';

export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const b = await req.json().catch(() => ({}));
  const pid = String(b.pubg_id || '').trim();
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });
  if (!/^\d{5,15}$/.test(pid))
    return NextResponse.json({ error: "PUBG ID noto'g'ri (faqat raqamlar, 5-15 ta)" }, { status: 400 });

  const { data, error } = await supabase
    .from('case_openings').update({ pubg_id: pid })
    .eq('id', b.id).eq('user_id', a.user.id).eq('status', 'pending')
    .select('id,prize').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });

  await notifyAdmins(`Sovrin uchun PUBG ID kiritildi (${data.prize === 'rp' ? 'Royale Pass' : '60 UC'}). Admin, Sovrinlar bo'limi.`);
  return NextResponse.json({ ok: true });
}
