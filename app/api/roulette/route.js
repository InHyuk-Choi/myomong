import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 룰렛표 추가 (관리자만)
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const items = Array.isArray(body.items) ? body.items : [];

  if (!name) return NextResponse.json({ ok: false, error: '룰렛 이름을 입력하세요.' }, { status: 400 });

  // items 정리: [{name, prob}]
  const clean = items
    .map((it) => ({ name: String(it.name || '').trim(), prob: Number(it.prob) }))
    .filter((it) => it.name && !Number.isNaN(it.prob));

  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('roulette_tables')
    .insert({ name, items: clean, is_current: true })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, table: data });
}

// 룰렛표 삭제 (관리자만)
export async function DELETE(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ ok: false, error: 'id 없음' }, { status: 400 });

  const sb = supabaseAdmin();
  const { error } = await sb.from('roulette_tables').delete().eq('id', id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
