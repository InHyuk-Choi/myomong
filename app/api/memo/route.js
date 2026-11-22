import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 사람+상품(업보)에 메모 저장 (관리자만). 팬 화면에서 호출.
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '관리자만 메모할 수 있어요.' }, { status: 401 });
  }
  const b = await req.json().catch(() => ({}));
  const viewer_id = String(b.viewer_id || '').trim();
  const item_name = String(b.item_name || '').trim();
  const memo = (b.memo == null ? '' : String(b.memo)).slice(0, 500) || null;
  if (!viewer_id || !item_name) {
    return NextResponse.json({ ok: false, error: 'viewer_id / item_name 필수' }, { status: 400 });
  }

  const sb = supabaseAdmin();
  // done_count 는 건드리지 않고 memo 만 upsert (충돌 시 memo 만 갱신)
  const { error } = await sb
    .from('deliveries')
    .upsert(
      { viewer_id, item_name, memo, updated_at: new Date().toISOString() },
      { onConflict: 'viewer_id,item_name' },
    );
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
