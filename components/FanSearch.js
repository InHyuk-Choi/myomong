'use client';

import { useState } from 'react';

// 검색 + 탭을 "새로고침 없이" 클라이언트에서 즉시 처리.
export default function FanSearch({ coinLabel = '코인' }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('upbo');
  const [results, setResults] = useState(null); // null=아직, []=결과없음
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState('');

  async function onSearch(e) {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.viewers || []);
    } catch {
      setResults([]);
    } finally {
      setSearched(query);
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <p className="secLabel">내 업보 확인</p>
      <form className="searchRow" onSubmit={onSearch}>
        <input
          className="searchInput"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="닉네임 또는 아이디로 찾기"
          autoComplete="off"
        />
        <button className="btn" type="submit" disabled={loading}>
          {loading ? '찾는 중…' : '찾기'}
        </button>
      </form>

      {results === null && (
        <p className="searchHint">
          본인 <b>닉네임</b>이나 <b>아이디</b>를 검색하면 내 업보와 {coinLabel} 개수가 나와요.
          (검색 전에는 다른 사람 기록이 보이지 않아요)
        </p>
      )}

      {results !== null && (
        <>
          <div className="tabbar" style={{ marginTop: 14 }}>
            <button type="button" className={`tab ${tab !== 'coin' ? 'active' : ''}`} onClick={() => setTab('upbo')}>
              업보 목록
            </button>
            <button type="button" className={`tab ${tab === 'coin' ? 'active' : ''}`} onClick={() => setTab('coin')}>
              {coinLabel}
            </button>
          </div>

          {results.length === 0 ? (
            <div className="empty">‘{searched}’ 검색 결과가 없어요.</div>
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
        </>
      )}
    </section>
  );
}
