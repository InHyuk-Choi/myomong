import { getAdminView, getSettings } from '@/lib/data';
import SparkleCursor from '@/components/SparkleCursor';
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

// 오른쪽 세로 자리 = 공지 + 안내 패널 (넓은 화면에서만)
function NoticeSide({ notice }) {
  return (
    <aside className="sideNotice right show">
      <p className="sideNoticeLabel">📢 공지</p>
      <div className="sideNoticeBody">
        {notice ? notice : '공지사항이 없어요.'}
      </div>
      <p className="sideNoticeHelp">내 닉네임이나 아이디를 검색하면 업보가 떠요.</p>
    </aside>
  );
}

export default async function FanPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = (await searchParams) || {};
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q || '').toString().trim();
  const name = SITE_NAME;

  let view, settings;
  try {
    [view, settings] = await Promise.all([getAdminView(), getSettings()]);
  } catch (e) {
    return (
      <div className="shell">
        <div className="card empty">
          데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
        </div>
      </div>
    );
  }

  const { total, viewerCount } = view;
  const {
    banner_url, station_url, tagline,
    left_banner_url, left_banner_link,
    notice, coin_keyword,
  } = settings;
  const coinLabel = (coin_keyword || '').trim() || '코인';

  const ql = q.toLowerCase();
  const results = q
    ? view.viewers.filter(
        (v) => v.id.toLowerCase().includes(ql) || (v.nick || '').toLowerCase().includes(ql),
      )
    : [];

  const bannerImg = banner_url ? <img src={banner_url} alt={`${name} 배너`} /> : null;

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
          <div className="deco">⋆ ˚｡⋆୧ ⋆｡˚ ⋆</div>
          <h1 className="title">{name}</h1>
          <p className="tagline">
            {tagline || '내 닉네임 · 아이디를 검색해서 내 업보를 확인하세요'}
          </p>
          <div className="stats">
            <div className="stat"><b>{viewerCount}</b><span>참여자</span></div>
            <div className="stat"><b>{total.quantity}</b><span>전체 업보</span></div>
            <div className="stat"><b>{total.remaining}</b><span>잔여</span></div>
            <div className="stat"><b>{total.coin}</b><span>{coinLabel}</span></div>
          </div>
        </header>

        {/* 공지 (모바일에서도 보이게 본문에도 표시) */}
        {notice && (
          <section className="card noticeCard">
            <p className="secLabel">📢 공지사항</p>
            <div className="noticeText">{notice}</div>
          </section>
        )}

        {/* 검색 */}
        <section className="card">
          <p className="secLabel">내 업보 찾기</p>
          <form className="searchRow" method="get" action={`/${slug}`}>
            <input
              className="searchInput"
              name="q"
              defaultValue={q}
              placeholder="닉네임 또는 아이디 입력"
              autoComplete="off"
            />
            <button className="btn" type="submit">검색</button>
          </form>

          {!q && (
            <p className="searchHint">
              본인 <b>닉네임</b>이나 <b>아이디</b>를 검색하면 내 업보와 {coinLabel} 개수가 나와요.
              (검색 전에는 다른 사람 기록이 보이지 않아요)
            </p>
          )}

          {q && results.length === 0 && (
            <div className="empty">‘{q}’ 검색 결과가 없어요.</div>
          )}

          {results.map((v) => (
            <div className="viewer" key={v.id}>
              <div className="head">
                <div>
                  <span className="nick">{v.nick}</span>
                  <span className="vid">({v.id})</span>
                </div>
                <span className="vtotal">
                  {coinLabel} {v.coin}개
                </span>
              </div>

              {v.items.length === 0 ? (
                <div className="empty" style={{ padding: '10px 0' }}>남은 업보가 없어요. 🎉</div>
              ) : (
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
              )}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
