import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 사이트 꾸미기 설정 저장 (관리자만).
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }
  const b = await req.json().catch(() => ({}));

  const patch = { id: 1, updated_at: new Date().toISOString() };
  if (b.banner_url !== undefined) patch.banner_url = b.banner_url || null;
  if (b.station_url !== undefined) patch.station_url = b.station_url || null;
  if (b.tagline !== undefined) patch.tagline = (b.tagline || '').slice(0, 200) || null;
  if (b.gallery !== undefined) {
    patch.gallery = Array.isArray(b.gallery) ? b.gallery.filter((u) => typeof u === 'string').slice(0, 20) : [];
  }

  const sb = supabaseAdmin();
  const { error } = await sb.from('site_settings').upsert(patch, { onConflict: 'id' });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
