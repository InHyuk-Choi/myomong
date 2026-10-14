import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 배송 처리 수량 저장 (관리자만).
// 사람+상품 단위로 "몇 개 해줬나" 숫자만 upsert 합니다.
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }
  const b = await req.json().catch(() => ({}));
  const viewer_id = String(b.viewer_id || '').trim();
  const item_name = String(b.item_name || '').trim();
  const done_count = Math.max(0, Number(b.done_count) || 0);

  if (!viewer_id || !item_name) {
    return NextResponse.json({ ok: false, error: 'viewer_id / item_name 필수' }, { status: 400 });
  }

  const sb = supabaseAdmin();
  const { error } = await sb
    .from('deliveries')
    .upsert(
      { viewer_id, item_name, done_count, updated_at: new Date().toISOString() },
      { onConflict: 'viewer_id,item_name' }
    );

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
