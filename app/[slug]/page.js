import { getAdminView, getSettings, getTables } from '@/lib/data';
import { isAdmin } from '@/lib/auth';
import SparkleCursor from '@/components/SparkleCursor';
import FanSearch from '@/components/FanSearch';
import { SITE_NAME } from '@/lib/config';

export const dynamic = 'force-dynamic';

function LeftBanner({ url, link }) {
  if (!url) return null;
  const img = <img src={url} alt="배너" />;
  const cls = 'sideBanner left show';
  return link ? (
    <a className={cls} href={link} target="_blank" rel="noopener noreferrer">{img}</a>
  ) : (
    <div className={cls}>{img}</div>
  );
}

function NoticeSide({ notice }) {
  return (
    <aside className="sideNotice right show">
      <p className="sideNoticeLabel">📢 공지</p>
      <div className="sideNoticeBody">{notice ? notice : '공지사항이 없어요.'}</div>
      <p className="sideNoticeHelp">내 닉네임이나 아이디를 검색하면 업보가 떠요.</p>
    </aside>
  );
}

export default async function FanPage({ params }) {
  const { slug } = await params;
  const name = SITE_NAME;
  const admin = await isAdmin();

  let view, settings, tables;
  try {
    [view, settings, tables] = await Promise.all([getAdminView(), getSettings(), getTables()]);
  } catch (e) {
    return (
      <div className="shell">
        <div className="card empty">데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>
      </div>
    );
  }

  const { total, viewerCount } = view;
  const {
    banner_url, station_url, tagline,
    left_banner_url, left_banner_link,
    notice, coin_keyword, weflab_roulette_url,
  } = settings;
  const coinLabel =
    (coin_keyword || '').split(/[\n,]/).map((s) => s.trim()).filter(Boolean)[0] || '코인';
  const bannerImg = banner_url ? <img src={banner_url} alt={`${name} 배너`} /> : null;

  // 관리자면 전체 시청자 목록을 바로 보여줌 (팬은 검색해야 보임)
  const allViewers = admin
    ? view.viewers.map((v) => ({
        id: v.id,
        nick: v.nick,
        coin: v.coin,
        items: v.items.map((it) => ({ name: it.name, remain: it.remain, memo: it.memo || '' })),
      }))
    : null;

  return (
    <>
      <SparkleCursor />
      <a className="adminLink" href={`/${slug}/admin`}>관리자</a>
      <LeftBanner url={left_banner_url} link={left_banner_link} />
      <NoticeSide notice={notice} />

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
          <div className="deco">⋆｡˚✦˚✩·｡ ⋆ ｡･ﾟ✧</div>
          <h1 className="title">{name}</h1>
          <p className="tagline">{tagline || '내 닉네임·아이디를 검색해서 업보를 확인하세요'}</p>
          <p className="statline">
            참여자 <b>{viewerCount}</b>명 · 전체 업보 <b>{total.quantity}</b> ·
            잔여 <b>{total.remaining}</b> · {coinLabel} <b>{total.coin}</b>
          </p>
        </header>

        {notice && (
          <section className="card noticeCard">
            <p className="secLabel">📢 공지사항</p>
            <div className="noticeText">{notice}</div>
          </section>
        )}

        <FanSearch coinLabel={coinLabel} isAdmin={admin} allViewers={allViewers} />

        {/* 룰렛 확률표 (접기/펼치기) */}
        <details className="card ratesBox">
          <summary>🎰 룰렛 확률표</summary>
          <div className="ratesBody">
            {tables.length > 0 ? (
              tables.map((t) => (
                <div key={t.id} style={{ marginBottom: 10 }}>
                  <b>{t.name}</b>
                  <div className="badges" style={{ marginTop: 6 }}>
                    {(t.items || []).map((it) => (
                      <span className="badge" key={it.name}>{it.name} {it.prob}%</span>
                    ))}
                  </div>
                </div>
              ))
            ) : weflab_roulette_url ? (
              <a href={weflab_roulette_url} target="_blank" rel="noopener noreferrer">
                위플랩에서 룰렛 확률 보기 →
              </a>
            ) : (
              <span className="muted">등록된 확률표가 없어요.</span>
            )}
          </div>
        </details>

        <p className="ledgerNote">위플랩 룰렛 기록에서 자동으로 반영되는 장부예요.</p>
      </div>
    </>
  );
}
