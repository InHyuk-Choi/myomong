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
  const textFields = [
    'banner_url', 'station_url',
    'left_banner_url', 'left_banner_link',
    'right_banner_url', 'right_banner_link',
    'weflab_alert_url', 'weflab_roulette_url',
  ];
  for (const k of textFields) {
    if (b[k] !== undefined) patch[k] = b[k] || null;
  }
  if (b.tagline !== undefined) patch.tagline = (b.tagline || '').slice(0, 200) || null;
  if (b.notice !== undefined) patch.notice = (b.notice || '').slice(0, 2000) || null;
  if (b.upbo_keywords !== undefined) patch.upbo_keywords = (b.upbo_keywords || '').slice(0, 1000) || null;
  if (b.coin_keyword !== undefined) patch.coin_keyword = (b.coin_keyword || '').slice(0, 100) || null;
  if (b.gallery !== undefined) {
    patch.gallery = Array.isArray(b.gallery) ? b.gallery.filter((u) => typeof u === 'string').slice(0, 20) : [];
  }

  const sb = supabaseAdmin();
  const { error } = await sb.from('site_settings').upsert(patch, { onConflict: 'id' });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
