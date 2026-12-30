import { NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase';
import { sendMessage } from '../../../../lib/bot';
import {
  getTashkentToday,
  fmtSum,
  fmtDateUz,
  formatDailySummary,
  escapeHtml,
} from '../../../../lib/budget';
import { getSnapshot } from '../../../../lib/store';

export const dynamic = 'force-dynamic';

function isAuthorized(req) {
  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  const secret = req.headers.get('x-cron-secret') || bearer || new URL(req.url).searchParams.get('secret') || '';

  const validSecrets = [process.env.CRON_SECRET, process.env.WEBHOOK_SECRET].filter(Boolean);
  if (validSecrets.length === 0) return false;
  return validSecrets.includes(secret);
}

async function runDaily(req) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const today = getTashkentToday();
  const dayNum = Number(today.slice(8, 10));

  const { data: profiles, error } = await supabase
    .from('budget_profiles')
    .select('*')
    .eq('reminders_enabled', true);

  if (error) return NextResponse.json({ ok: false, error: 'db' }, { status: 500 });

  let sent = 0;
  for (const p of profiles || []) {
    if (p.last_reminded_date === today) continue;
    try {
      const snap = await getSnapshot(p);
      const b = snap.budget;
      const lines = [];

      if (dayNum === Number(p.oylik_day)) {
        lines.push('🎉 <b>Bugun oylik kuni!</b> Summa tushsa botga kiriting — yangi kunlik limitni darhol hisoblayman.');
        lines.push('');
      } else if (dayNum === Number(p.avans_day)) {
        lines.push('🎉 <b>Bugun avans kuni!</b> Summa tushsa botga kiriting — kunlik limitni yangilayman.');
        lines.push('');
      }

      if (b.urgentBills.length > 0) {
        const dueToday = b.urgentBills.filter((x) => x.isDueToday);
        const overdue = b.urgentBills.filter((x) => x.overdue);
        if (dueToday.length > 0) {
          for (const bill of dueToday) {
            lines.push(`🔔 <b>Bugun ${escapeHtml(bill.title)} to'lovi kuni:</b> ${fmtSum(bill.amount)}`);
          }
          lines.push('');
        } else if (overdue.length > 0) {
          for (const bill of overdue) {
            lines.push(`⚠️ <b>${escapeHtml(bill.title)} muddati o'tgan:</b> ${fmtSum(bill.amount)} (${fmtDateUz(bill.nextDue)})`);
          }
          lines.push('');
        }
      }

      lines.push(formatDailySummary(b, p));
      lines.push('');
      lines.push('<i>Xarajat yozish uchun shunchaki: <code>45 000 tushlik</code></i>');

      const kb = [];
      if (b.urgentBills.some((x) => x.daysUntil <= 1)) {
        const bill = b.urgentBills.find((x) => x.daysUntil <= 1);
        kb.push([{ text: `✅ ${bill.title} to'landi`, callback_data: `bill_pay:${bill.id}` }]);
      }
      if (dayNum === Number(p.oylik_day) || dayNum === Number(p.avans_day)) {
        const kind = dayNum === Number(p.oylik_day) ? 'oylik' : 'avans';
        kb.push([{ text: `💰 ${kind === 'oylik' ? 'Oylik' : 'Avans'} kiritish`, callback_data: `inc_pick:${kind}` }]);
      }
      if (process.env.APP_URL) {
        kb.push([{ text: '📱 Reja ilovasini ochish', web_app: { url: process.env.APP_URL } }]);
      }

      await sendMessage(p.telegram_id, lines.join('\n'), kb.length ? { reply_markup: { inline_keyboard: kb } } : {});
      await supabase.from('budget_profiles').update({ last_reminded_date: today }).eq('id', p.id);
      sent += 1;
    } catch (e) {
      console.error('CRON_USER_ERROR', p.telegram_id, e?.message || e);
    }
  }

  return NextResponse.json({ ok: true, today, sent });
}

export async function GET(req) {
  return runDaily(req);
}

export async function POST(req) {
  return runDaily(req);
}
