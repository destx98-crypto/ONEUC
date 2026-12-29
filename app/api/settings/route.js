import { NextResponse } from 'next/server';
import { requireProfile } from '../../../lib/auth';
import {
  updateProfile,
  upsertPrimaryCredit,
  adjustBalance,
  getSnapshot,
} from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function PATCH(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  const patch = {};

  if (b.oylik_day !== undefined) {
    const d = Math.round(Number(b.oylik_day));
    if (!Number.isInteger(d) || d < 1 || d > 28) {
      return NextResponse.json({ error: "Oylik kuni 1-28 oralig'ida bo'lsin" }, { status: 400 });
    }
    patch.oylik_day = d;
  }
  if (b.avans_day !== undefined) {
    const d = Math.round(Number(b.avans_day));
    if (!Number.isInteger(d) || d < 1 || d > 28) {
      return NextResponse.json({ error: "Avans kuni 1-28 oralig'ida bo'lsin" }, { status: 400 });
    }
    patch.avans_day = d;
  }
  if (b.save_percent !== undefined) {
    const p = Math.round(Number(b.save_percent));
    if (!Number.isInteger(p) || p < 0 || p > 70) {
      return NextResponse.json({ error: "Jamg'arma foizi 0-70% bo'lsin" }, { status: 400 });
    }
    patch.save_percent = p;
  }
  if (b.savings_goal !== undefined) {
    const g = Math.round(Number(b.savings_goal) || 0);
    if (g < 0) return NextResponse.json({ error: "Maqsad manfiy bo'lmasin" }, { status: 400 });
    patch.savings_goal = g;
  }
  if (b.savings_goal_name !== undefined) {
    patch.savings_goal_name = String(b.savings_goal_name || '').trim().slice(0, 60);
  }
  if (b.reminders_enabled !== undefined) {
    patch.reminders_enabled = Boolean(b.reminders_enabled);
  }
  if (b.onboarded !== undefined) {
    patch.onboarded = Boolean(b.onboarded);
  }

  try {
    const oylikDay = patch.oylik_day ?? profile.oylik_day;
    const avansDay = patch.avans_day ?? profile.avans_day;
    if (oylikDay === avansDay) {
      return NextResponse.json({ error: 'Oylik va avans kunlari har xil bo\'lsin' }, { status: 400 });
    }

    const updated = Object.keys(patch).length > 0
      ? await updateProfile(profile.id, patch)
      : profile;

    if (b.credit && typeof b.credit === 'object') {
      await upsertPrimaryCredit(updated, {
        amount: Number(b.credit.amount) || 0,
        dueDay: Number(b.credit.due_day) || 11,
        reserveMode: b.credit.reserve_mode || 'cycle',
        title: b.credit.title || 'Kredit',
      });
    }

    if (b.initial_balance !== undefined && b.initial_balance !== '' && b.initial_balance !== null) {
      const bal = Math.round(Number(b.initial_balance));
      if (Number.isFinite(bal) && bal >= 0) {
        await adjustBalance(updated, bal);
      }
    }

    return NextResponse.json(await getSnapshot(updated));
  } catch (e) {
    console.error('SETTINGS_ERROR', e?.message || e);
    return NextResponse.json({ error: e?.message || 'db' }, { status: 400 });
  }
}
