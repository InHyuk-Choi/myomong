import Link from 'next/link';
import { getFanView } from '@/lib/data';

export const dynamic = 'force-dynamic'; // 매 요청마다 최신 데이터

export default async function FanPage({ params }) {
  const { slug } = await params;
  const name = process.env.NEXT_PUBLIC_STREAMER_NAME || '업보시트';

  let view;
  try {
    view = await getFanView();
  } catch (e) {
    return (
      <div className="shell">
        <div className="card empty">
          데이터를 불러오지 못했어요. 환경변수(Supabase) 설정을 확인해 주세요.
        </div>
      </div>
    );
  }

  const { viewers, total, viewerCount, threshold } = view;

  return (
    <div className="shell">
      <header className="card cover">
        <h1>⋆｡˚ {name} ˚｡⋆</h1>
        <div className="sub">
          업보 기록을 팬과 함께 · 기준 {threshold}% 이하 당첨만 집계
        </div>
        <div className="stats">
          <div className="stat"><b>{viewerCount}</b><span>시청자</span></div>
          <div className="stat"><b>{total.quantity}</b><span>전체 업보</span></div>
          <div className="stat"><b>{total.delivered}</b><span>완료</span></div>
          <div className="stat"><b>{total.remaining}</b><span>잔여</span></div>
        </div>
      </header>

      <section className="card">
        {viewers.length === 0 ? (
          <div className="empty">아직 기록이 없어요.</div>
        ) : (
          viewers.map((v) => (
            <div className="viewer" key={v.id}>
              <div className="head">
                <div>
                  <span className="nick">{v.nick}</span>
                  <span className="vid">{v.id}</span>
                </div>
                <span className="vtotal">
                  잔여 {v.items.reduce((s, it) => s + it.remain, 0)} / 총 {v.total}
                </span>
              </div>
              <div className="items">
                {v.items.map((it) => (
                  <span className={`chip ${it.remain === 0 ? 'full' : ''}`} key={it.name}>
                    <span>{it.name}</span>
                    {it.remain > 0 ? (
                      <span className="q">×{it.remain}</span>
                    ) : (
                      <span className="ok">완료</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <div style={{ textAlign: 'center' }}>
        <Link href={`/${slug}/admin`} style={{ fontSize: 12, color: '#89a' }}>
          관리자
        </Link>
      </div>
    </div>
  );
}
