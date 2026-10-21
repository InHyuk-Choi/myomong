import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { parseWin, insertWin } from '@/lib/ingest';

// 확장프로그램이 위플랩 이벤트를 그대로 넘기는 입구.
// x-ingest-token 으로 인증. 원본을 captures 에 보관하고,
// 룰렛 당첨이면 wins 에도 자동 저장합니다. (해석은 여기 서버에서)
export async function POST(req) {
  const token = req.headers.get('x-ingest-token');
  if (!process.env.INGEST_TOKEN || token !== process.env.INGEST_TOKEN) {
    return NextResponse.json({ ok: false, error: 'bad token' }, { status: 401 });
  }

  const ev = await req.json().catch(() => null);
  if (!ev) return NextResponse.json({ ok: false, error: 'bad body' }, { status: 400 });

  let win = null, saved = null;
  try {
    win = parseWin(ev);
    if (win) saved = await insertWin(win);
  } catch (e) {
    saved = { ok: false, reason: String(e.message || e) };
  }

  // 원본 보관 (디버그용). 실패해도 전체는 성공 처리.
  try {
    const sb = supabaseAdmin();
    await sb.from('captures').insert({
      source: String(ev.source || 'unknown').slice(0, 40),
      payload: ev,
      parsed_win: !!(saved && saved.inserted),
    });
  } catch {}

  return NextResponse.json({
    ok: true,
    matchedWin: !!win,
    inserted: saved?.inserted || false,
    duplicate: saved?.duplicate || false,
  });
}

// 브라우저에서 눈으로 확인용 (GET 하면 안내)
export function GET() {
  return NextResponse.json({ ok: true, hint: '확장프로그램이 POST 로 이벤트를 보내는 입구입니다.' });
}
