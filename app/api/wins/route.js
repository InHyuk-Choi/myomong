import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 당첨 기록 추가.
//  - 관리자 화면에서 손으로 넣을 때: 관리자 쿠키로 인증
//  - (2단계) 확장프로그램이 자동으로 넣을 때: 헤더 x-ingest-token 으로 인증
//
// 즉 손 입력과 자동 수집이 "같은 문"으로 들어옵니다.
async function authorized(req) {
  if (await isAdmin()) return true;
  const token = req.headers.get('x-ingest-token');
  if (token && process.env.INGEST_TOKEN && token === process.env.INGEST_TOKEN) return true;
  return false;
}

export async function POST(req) {
  if (!(await authorized(req))) {
    return NextResponse.json({ ok: false, error: '권한이 없어요.' }, { status: 401 });
  }

  const b = await req.json().catch(() => ({}));
  const viewer_id = String(b.viewer_id || '').trim();
  const item_name = String(b.item_name || '').trim();
  if (!viewer_id || !item_name) {
    return NextResponse.json(
      { ok: false, error: 'viewer_id 와 item_name 은 필수예요.' },
      { status: 400 }
    );
  }

  const won_at = b.won_at ? new Date(b.won_at).toISOString() : null;

  const row = {
    viewer_id,
    viewer_nick: String(b.viewer_nick || viewer_id).trim(),
    roulette_name: String(b.roulette_name || '').trim(),
    item_name,
    prob: b.prob == null || b.prob === '' ? null : Number(b.prob),
    amount: b.amount == null || b.amount === '' ? null : Number(b.amount),
    qty: b.qty ? Number(b.qty) : 1,
    won_at,
  };

  // 중복 방지 열쇠: 같은 당첨이 두 번 들어오는 걸 DB가 막습니다.
  // (확장프로그램이 재연결할 때 같은 이벤트를 다시 보내도 안전)
  if (b.dedupe_key) {
    row.dedupe_key = String(b.dedupe_key);
  } else {
    const basis = [viewer_id, won_at || '', row.roulette_name, item_name, row.amount ?? ''].join('|');
    row.dedupe_key = crypto.createHash('sha1').update(basis).digest('hex');
  }

  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('wins')
    .upsert(row, { onConflict: 'dedupe_key', ignoreDuplicates: true })
    .select();

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  const inserted = data && data.length > 0;
  return NextResponse.json({ ok: true, inserted, duplicate: !inserted });
}
