import { NextResponse } from 'next/server';
import { requireProfile } from '../../../lib/auth';
import { getSnapshot } from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const { profile, res } = await requireProfile(req);
  if (res) return res;
  try {
    const snap = await getSnapshot(profile);
    return NextResponse.json(snap);
  } catch (e) {
    console.error('STATE_ERROR', e?.message || e);
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }
}
