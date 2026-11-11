import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 당첨 1건에 관리자 메모 저장/수정 (관리자만).
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }
  const b = await req.json().catch(() => ({}));
  const id = b.id;
  if (!id) return NextResponse.json({ ok: false, error: 'id 필요' }, { status: 400 });
  const memo = (b.memo == null ? '' : String(b.memo)).slice(0, 500) || null;

  const sb = supabaseAdmin();
  const { error } = await sb.from('wins').update({ memo }).eq('id', id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
