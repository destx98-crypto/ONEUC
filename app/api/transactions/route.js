import { NextResponse } from 'next/server';
import { requireProfile } from '../../../lib/auth';
import {
  recordIncome,
  recordExpense,
  moveSaving,
  adjustBalance,
  deleteTx,
  getSnapshot,
} from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  try {
    let created = null;
    if (b.tx_type === 'income') {
      created = await recordIncome(profile, {
        amount: b.amount,
        kind: b.category || 'oylik',
        note: b.note || '',
        autoSave: b.auto_save !== false,
        goalId: b.goal_id || null,
        autoSaveAmount: b.auto_save_amount ?? null,
      });
    } else if (b.tx_type === 'expense') {
      created = await recordExpense(profile, {
        amount: b.amount,
        category: b.category,
        note: b.note || '',
      });
    } else if (b.tx_type === 'saving_add' || b.tx_type === 'saving_withdraw') {
      created = await moveSaving(profile, {
        amount: b.amount,
        direction: b.tx_type === 'saving_withdraw' ? 'withdraw' : 'add',
        note: b.note || '',
        goalId: b.goal_id || null,
      });
    } else if (b.tx_type === 'adjust') {
      created = await adjustBalance(profile, b.target_balance);
    } else {
      return NextResponse.json({ error: 'bad_type' }, { status: 400 });
    }

    const snap = await getSnapshot(profile);
    return NextResponse.json({ ...snap, created });
  } catch (e) {
    return NextResponse.json({ error: e?.message || 'db' }, { status: 400 });
  }
}

export async function DELETE(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    await deleteTx(profile, b.id);
    const snap = await getSnapshot(profile);
    return NextResponse.json(snap);
  } catch (e) {
    console.error('TX_DELETE_ERROR', e?.message || e);
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }
}
