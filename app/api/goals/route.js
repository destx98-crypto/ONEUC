import { NextResponse } from 'next/server';
import { requireProfile } from '../../../lib/auth';
import {
  createGoal,
  updateGoal,
  deleteGoal,
  getSnapshot,
} from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  try {
    const goal = await createGoal(profile, {
      title: b.title,
      targetAmount: b.target_amount,
      months: b.months,
      deadlineDate: b.deadline_date,
    });
    const snap = await getSnapshot(profile);
    return NextResponse.json({ ...snap, goal });
  } catch (e) {
    return NextResponse.json({ error: e?.message || 'db' }, { status: 400 });
  }
}

export async function PATCH(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;

  const b = await req.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'id kerak' }, { status: 400 });

  try {
    await updateGoal(profile, b.id, {
      title: b.title,
      target_amount: b.target_amount,
      deadline_date: b.deadline_date,
      months: b.months,
      is_active: b.is_active,
    });
    return NextResponse.json(await getSnapshot(profile));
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
    await deleteGoal(profile, b.id);
    return NextResponse.json(await getSnapshot(profile));
  } catch (e) {
    console.error('GOAL_DELETE_ERROR', e?.message || e);
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }
}
