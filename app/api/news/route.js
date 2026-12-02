import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';
import { requireUser } from '../../../lib/auth';

export async function GET(req) {
  const { res } = await requireUser(req);
  if (res) return res;

  const { data } = await supabase
    .from('news')
    .select('id, title, body, published_at')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(20);

  return NextResponse.json({ news: data ?? [] });
}
