import { getAdminView, getSettings, getTables } from '@/lib/data';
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

function NoticeSide({ notice }) {
  return (
    <aside className="sideNotice right show">
      <p className="sideNoticeLabel">📢 공지</p>
      <div className="sideNoticeBody">{notice ? notice : '공지사항이 없어요.'}</div>
      <p className="sideNoticeHelp">내 닉네임이나 아이디를 검색하면 업보가 떠요.</p>
    </aside>
  );
}

export default async function FanPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = (await searchParams) || {};
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q || '').toString().trim();
  const tab = (Array.isArray(sp.tab) ? sp.tab[0] : sp.tab || 'upbo').toString();
  const name = SITE_NAME;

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
  const coinLabel = (coin_keyword || '').trim() || '코인';

  const ql = q.toLowerCase();
  const results = q
    ? view.viewers.filter(
        (v) => v.id.toLowerCase().includes(ql) || (v.nick || '').toLowerCase().includes(ql),
      )
    : [];

  const base = `/${slug}`;
  const qs = (t) => `${base}?${q ? `q=${encodeURIComponent(q)}&` : ''}tab=${t}`;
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

        {/* 내 업보 확인 (검색) */}
        <section className="card">
          <p className="secLabel">내 업보 확인</p>
          <form className="searchRow" method="get" action={base}>
            <input className="searchInput" name="q" defaultValue={q}
              placeholder="닉네임 또는 아이디로 찾기" autoComplete="off" />
            <input type="hidden" name="tab" value={tab} />
            <button className="btn" type="submit">찾기</button>
          </form>
          {!q && (
            <p className="searchHint">
              본인 <b>닉네임</b>이나 <b>아이디</b>를 검색하면 내 업보와 {coinLabel} 개수가 나와요.
              (검색 전에는 다른 사람 기록이 보이지 않아요)
            </p>
          )}
        </section>

        {/* 검색 결과 (탭: 업보 목록 / 코인) */}
        {q && (
          <section className="card">
            <div className="tabbar">
              <a className={`tab ${tab !== 'coin' ? 'active' : ''}`} href={qs('upbo')}>업보 목록</a>
              <a className={`tab ${tab === 'coin' ? 'active' : ''}`} href={qs('coin')}>{coinLabel}</a>
            </div>

            {results.length === 0 ? (
              <div className="empty">‘{q}’ 검색 결과가 없어요.</div>
            ) : tab === 'coin' ? (
              <table className="ledger">
                <thead><tr><th>닉네임</th><th>{coinLabel}</th><th>합계</th></tr></thead>
                <tbody>
                  {results.map((v) => (
                    <tr key={v.id}>
                      <td><span className="lnick">{v.nick}</span><span className="lid">({v.id})</span></td>
                      <td><span className="badge coin">🎟 {coinLabel} ×{v.coin}</span></td>
                      <td className="lcount">{v.coin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="ledger">
                <thead><tr><th>닉네임</th><th>업보</th><th>잔여</th></tr></thead>
                <tbody>
                  {results.map((v) => {
                    const remain = v.items.reduce((s, it) => s + it.remain, 0);
                    return (
                      <tr key={v.id}>
                        <td><span className="lnick">{v.nick}</span><span className="lid">({v.id})</span></td>
                        <td>
                          {v.items.length === 0 ? (
                            <span className="muted">남은 업보 없음 🎉</span>
                          ) : (
                            <span className="badges">
                              {v.items.map((it) => (
                                <span className={`badge ${it.remain === 0 ? 'done' : ''}`} key={it.name}>
                                  {it.name}{it.remain > 0 ? ` ×${it.remain}` : ' 완료'}
                                </span>
                              ))}
                            </span>
                          )}
                        </td>
                        <td className="lcount">{remain}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        )}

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
