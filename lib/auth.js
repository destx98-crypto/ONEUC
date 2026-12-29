import { NextResponse } from 'next/server';
import { verifyInitData } from './telegram';
import { getOrCreateProfile } from './store';

export async function requireProfile(req) {
  const initData = req.headers.get('x-init-data');
  const tg = verifyInitData(initData, process.env.BOT_TOKEN);
  if (!tg) {
    return { res: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  }
  try {
    const profile = await getOrCreateProfile(tg);
    return { profile };
  } catch (e) {
    console.error('AUTH_PROFILE_ERROR', e?.message || e);
    return { res: NextResponse.json({ error: 'db' }, { status: 500 }) };
  }
}
