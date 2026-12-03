import { supabase } from './supabase';
import { notifyUser } from './notify';

const HOURS = 12; // to'lanmagan bitim shuncha soatdan keyin bekor bo'ladi

export async function expireStale() {
  try {
    const cutoff = new Date(Date.now() - HOURS * 3600 * 1000).toISOString();
    const { data } = await supabase
      .from('escrow_deals')
      .update({ status: 'cancelled' })
      .eq('status', 'awaiting_payment')
      .lt('created_at', cutoff)
      .select('id,listing_id,buyer_id');
    for (const d of data || []) {
      await supabase.from('listings').update({ status: 'active' }).eq('id', d.listing_id).eq('status', 'reserved');
      await supabase.from('audit_log').insert({ action: 'deal_expired', entity: 'escrow_deals', entity_id: d.id });
      await notifyUser(d.buyer_id, `Bitim ${d.id.slice(0, 8)} to'lov kelmagani uchun bekor qilindi.`);
    }
  } catch {}
}
