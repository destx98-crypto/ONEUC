import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';
import { notifyUser, notifyAdmins } from '../../../lib/notify';
import { expireStale } from '../../../lib/expire';

const FEE = 0.05;
const SEL =
  'id,listing_id,buyer_id,seller_id,amount_uzs,commission_uzs,status,review_deadline,created_at,' +
  'listing:listings(title,category,screenshots),' +
  'buyer:users!escrow_deals_buyer_id_fkey(first_name),' +
  'seller:users!escrow_deals_seller_id_fkey(first_name)';

export async function GET(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  await expireStale();
  const uid = a.user.id;
  const { data, error } = await supabase
    .from('escrow_deals').select(SEL)
    .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({
    items: data, me: uid, role: a.user.role, pay_info: process.env.PAY_INFO || '',
  });
}

export async function POST(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  if (a.user.is_blocked) return NextResponse.json({ error: 'Bloklangansiz' }, { status: 403 });

  const { data: bl } = await supabase
    .from('blacklist').select('id').eq('telegram_id', a.user.telegram_id).limit(1);
  if (bl && bl.length) return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  if (!b.listing_id) return NextResponse.json({ error: 'listing_id kerak' }, { status: 400 });

  const { data: l } = await supabase
    .from('listings').select('id,seller_id,price_uzs,status,title').eq('id', b.listing_id).maybeSingle();
  if (!l || l.status !== 'active')
    return NextResponse.json({ error: "E'lon band yoki sotilgan" }, { status: 409 });
  if (l.seller_id === a.user.id)
    return NextResponse.json({ error: "O'z e'loningizni sotib ololmaysiz" }, { status: 400 });

  const { count } = await supabase
    .from('escrow_deals').select('id', { count: 'exact', head: true })
    .eq('buyer_id', a.user.id).eq('status', 'awaiting_payment');
  if (count >= 3)
    return NextResponse.json({ error: "To'lanmagan bitimlar ko'p (max 3)" }, { status: 429 });

  // e'lonni band qilish (faqat active bo'lsa)
  const { data: claimed } = await supabase
    .from('listings').update({ status: 'reserved' })
    .eq('id', l.id).eq('status', 'active').select('id').maybeSingle();
  if (!claimed) return NextResponse.json({ error: "E'lon band yoki sotilgan" }, { status: 409 });

  const fee = Math.round(Number(l.price_uzs) * FEE);
  const { data: deal, error } = await supabase
    .from('escrow_deals')
    .insert({
      listing_id: l.id, buyer_id: a.user.id, seller_id: l.seller_id,
      amount_uzs: l.price_uzs, commission_uzs: fee,
    })
    .select('id').single();
  if (error) {
    await supabase.from('listings').update({ status: 'active' }).eq('id', l.id).eq('status', 'reserved');
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }

  await Promise.all([
    notifyAdmins(`Yangi bitim ${deal.id.slice(0, 8)}: ${l.title}, ${Number(l.price_uzs).toLocaleString('ru-RU')} so'm. To'lovni kuting.`),
    notifyUser(l.seller_id, `E'loningiz uchun xaridor topildi: ${l.title}. To'lov tasdiqlangach xabar beramiz.`),
  ]);
  return NextResponse.json({ deal, pay_info: process.env.PAY_INFO || '' });
}

// Foydalanuvchi harakatlari: cancel, delivered, confirm, dispute
export async function PATCH(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const uid = a.user.id;
  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  const { data: d } = await supabase
    .from('escrow_deals').select('id,listing_id,buyer_id,seller_id,status').eq('id', b.id).maybeSingle();
  if (!d || (d.buyer_id !== uid && d.seller_id !== uid))
    return NextResponse.json({ error: 'Topilmadi' }, { status: 404 });
  const isBuyer = d.buyer_id === uid;

  const rules = {
    cancel: { who: isBuyer, from: ['awaiting_payment'], set: { status: 'cancelled' } },
    delivered: {
      who: !isBuyer, from: ['paid'],
      set: { status: 'delivered', review_deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString() },
    },
    confirm: { who: isBuyer, from: ['delivered'], set: { status: 'confirmed' } },
    dispute: { who: true, from: ['paid', 'delivered'], set: { status: 'disputed' } },
  };
  const r = rules[b.action];
  if (!r) return NextResponse.json({ error: 'action' }, { status: 400 });
  if (!r.who) return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });

  let reason = '';
  if (b.action === 'dispute') {
    reason = String(b.reason || '').trim().slice(0, 1000);
    if (reason.length < 5) return NextResponse.json({ error: 'Sabab kamida 5 belgi' }, { status: 400 });
  }

  const { data: upd, error } = await supabase
    .from('escrow_deals').update(r.set)
    .eq('id', d.id).in('status', r.from).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  if (!upd) return NextResponse.json({ error: 'Holat mos emas' }, { status: 409 });

  if (b.action === 'cancel') {
    await supabase.from('listings').update({ status: 'active' }).eq('id', d.listing_id).eq('status', 'reserved');
  }
  if (b.action === 'dispute') {
    await supabase.from('disputes').insert({ deal_id: d.id, opened_by: uid, reason });
  }
  await supabase.from('audit_log').insert({
    actor_id: uid, action: 'deal_' + b.action, entity: 'escrow_deals', entity_id: d.id,
  });

  const sid = d.id.slice(0, 8);
  const other = isBuyer ? d.seller_id : d.buyer_id;
  if (b.action === 'cancel') await notifyUser(d.seller_id, `Xaridor bitimni bekor qildi (${sid}). E'lon yana faol.`);
  if (b.action === 'delivered') await notifyUser(d.buyer_id, `Sotuvchi akkauntni yetkazdi (${sid}). 24 soat ichida tekshirib tasdiqlang yoki nizo oching.`);
  if (b.action === 'confirm') {
    await Promise.all([
      notifyAdmins(`Xaridor tasdiqladi (${sid}). Sotuvchiga to'lang.`),
      notifyUser(d.seller_id, `Xaridor tasdiqladi (${sid}). To'lov tez orada o'tkaziladi.`),
    ]);
  }
  if (b.action === 'dispute') {
    await Promise.all([
      notifyAdmins(`Nizo ochildi (${sid}): ${reason.slice(0, 200)}`),
      notifyUser(other, `Bitimda nizo ochildi (${sid}). Admin ko'rib chiqadi.`),
    ]);
  }
  return NextResponse.json({ ok: true });
}
