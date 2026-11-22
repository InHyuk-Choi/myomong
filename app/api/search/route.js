import { NextResponse } from 'next/server';
import { searchViewers } from '@/lib/data';
import { isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// 팬 화면 검색 (공개). q 없으면 빈 배열. 매칭된 시청자만 반환(비공개 유지).
// 메모는 관리자에게만 내려보냄 (팬에게는 아예 포함 안 함).
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (!q) return NextResponse.json({ viewers: [] });
  try {
    const admin = await isAdmin();
    const viewers = await searchViewers(q);
    const slim = viewers.map((v) => ({
      id: v.id,
      nick: v.nick,
      coin: v.coin,
      items: v.items.map((it) => ({
        name: it.name,
        remain: it.remain,
        ...(admin ? { memo: it.memo || '' } : {}),
      })),
    }));
    return NextResponse.json({ viewers: slim });
  } catch (e) {
    return NextResponse.json({ viewers: [], error: '검색 실패' }, { status: 500 });
  }
}
