import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';
import { requireUser } from '../../../lib/auth';

export async function GET(req) {
  const { res } = await requireUser(req);
  if (res) return res;

  const { data } = await supabase
    .from('uc_packages')
    .select('id, uc_amount, price_uzs')
    .eq('is_active', true)
    .order('sort');

  return NextResponse.json({ packages: data ?? [], pay_info: process.env.PAY_INFO ?? '' });
}
