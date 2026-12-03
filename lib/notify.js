import { supabase } from './supabase';
import { sendMessage } from './bot';

export async function notifyUser(userId, text) {
  if (!userId) return;
  const { data } = await supabase.from('users').select('telegram_id').eq('id', userId).maybeSingle();
  if (data) await sendMessage(data.telegram_id, text);
}

export async function notifyAdmins(text) {
  const { data } = await supabase.from('users').select('telegram_id').eq('role', 'admin');
  await Promise.all((data || []).map((a) => sendMessage(a.telegram_id, text)));
}
