import { NextResponse } from 'next/server';
import { requireUser } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export async function GET(req) {
  const a = await requireUser(req);
  if (a.res) return a.res;
  const { data, error } = await supabase
    .from('banners')
    .select('id,image_url,link_url')
    .eq('is_active', true)
    .not('image_url', 'is', null)
    .order('slot');
  if (error) return NextResponse.json({ error: 'db' }, { status: 500 });
  return NextResponse.json({ items: data });
}
