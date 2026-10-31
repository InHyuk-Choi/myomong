import Link from 'next/link';
import { getFanView, getSettings } from '@/lib/data';
import SparkleCursor from '@/components/SparkleCursor';
import { SITE_NAME } from '@/lib/config';

export const dynamic = 'force-dynamic';

function SideBanner({ url, link, side }) {
  if (!url) return null;
  const img = <img src={url} alt={`${side} 배너`} />;
  const cls = `sideBanner ${side} show`;
  return link ? (
    <a className={cls} href={link} target="_blank" rel="noopener noreferrer">{img}</a>
  ) : (
    <div className={cls}>{img}</div>
  );
}

export default async function FanPage({ params }) {
  const { slug } = await params;
  const name = SITE_NAME;

  let view, settings;
  try {
    [view, settings] = await Promise.all([getFanView(), getSettings()]);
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
  const {
    banner_url, station_url, tagline, gallery,
    left_banner_url, left_banner_link,
    right_banner_url, right_banner_link,
  } = settings;

  const bannerImg = banner_url ? <img src={banner_url} alt={`${name} 배너`} /> : null;

  return (
    <>
      <SparkleCursor />
      <SideBanner url={left_banner_url} link={left_banner_link} side="left" />
      <SideBanner url={right_banner_url} link={right_banner_link} side="right" />

      <div className="shell">
        {banner_url &&
          (station_url ? (
            <a className="banner" href={station_url} target="_blank" rel="noopener noreferrer">
              {bannerImg}
            </a>
          ) : (
            <div className="banner">{bannerImg}</div>
          ))}

        <header className="card cover">
          <div className="deco">⋆ ˚｡⋆୧ ⋆｡˚ ⋆</div>
          <h1 className="title">{name}</h1>
          <p className="tagline">
            {tagline || `룰렛 업보를 팬과 함께 · 기준 ${threshold}% 이하 당첨만 집계`}
          </p>
          <div className="stats">
            <div className="stat"><b>{viewerCount}</b><span>시청자</span></div>
            <div className="stat"><b>{total.quantity}</b><span>전체 업보</span></div>
            <div className="stat"><b>{total.delivered}</b><span>완료</span></div>
            <div className="stat"><b>{total.remaining}</b><span>잔여</span></div>
          </div>
        </header>

        {gallery.length > 0 && (
          <section className="card gallerySec">
            <p className="secLabel">갤러리</p>
            <div className="gallery">
              {gallery.map((url, i) => (
                <div className="shot" key={i}>
                  <img src={url} alt={`갤러리 ${i + 1}`} loading="lazy" />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="card">
          <p className="secLabel">업보 목록</p>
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
                    잔여 {v.items.reduce((s, it) => s + it.remain, 0)} · 총 {v.total}
                  </span>
                </div>
                <div className="items">
                  {v.items.map((it) => (
                    <span className={`chip ${it.remain === 0 ? 'full' : ''}`} key={it.name}>
                      <span className="name">{it.name}</span>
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

        <div className="footerLink">
          <Link href={`/${slug}/admin`}>관리자</Link>
        </div>
      </div>
    </>
  );
}
