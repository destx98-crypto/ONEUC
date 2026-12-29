import { NextResponse } from 'next/server';
import { verifyInitData } from '../../../lib/telegram';
import { getOrCreateProfile, getSnapshot } from '../../../lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const tgUser = verifyInitData(body.initData, process.env.BOT_TOKEN);
  if (!tgUser) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const profile = await getOrCreateProfile(tgUser);
    const snap = await getSnapshot(profile);
    return NextResponse.json(snap);
  } catch (e) {
    console.error('AUTH_ERROR', e?.message || e);
    return NextResponse.json({ error: 'db' }, { status: 500 });
  }
}
