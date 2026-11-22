import { NextResponse } from 'next/server';
import { searchViewers } from '@/lib/data';

export const dynamic = 'force-dynamic';

// 팬 화면 검색 (공개). q 없으면 빈 배열. 매칭된 시청자만 반환(비공개 유지).
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (!q) return NextResponse.json({ viewers: [] });
  try {
    const viewers = await searchViewers(q);
    const slim = viewers.map((v) => ({
      id: v.id,
      nick: v.nick,
      coin: v.coin,
      items: v.items.map((it) => ({ name: it.name, remain: it.remain, memo: it.memo || '' })),
    }));
    return NextResponse.json({ viewers: slim });
  } catch (e) {
    return NextResponse.json({ viewers: [], error: '검색 실패' }, { status: 500 });
  }
}
