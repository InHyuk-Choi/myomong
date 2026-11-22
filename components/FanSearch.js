'use client';

import { useState } from 'react';

// 각 업보 항목의 메모 (관리자면 수정 가능, 팬은 보기만)
function MemoRow({ viewerId, itemName, initial, isAdmin }) {
  const [memo, setMemo] = useState(initial || '');
  const [draft, setDraft] = useState(initial || '');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch('/api/memo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ viewer_id: viewerId, item_name: itemName, memo: draft }),
      });
      if (!res.ok) throw new Error();
      setMemo(draft);
      setEditing(false);
    } catch {
      /* 실패 시 그대로 둠 */
    } finally {
      setSaving(false);
    }
  }

  // 팬(비관리자)에게는 메모를 아예 안 보여줌
  if (!isAdmin) return null;

  return editing ? (
      <div className="memoEdit">
        <input
          className="memoInput"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="메모 입력"
          autoFocus
        />
        <button className="btn ghost memoBtn" onClick={save} disabled={saving}>
          {saving ? '…' : '저장'}
        </button>
        <button className="btn ghost memoBtn" onClick={() => { setDraft(memo); setEditing(false); }}>취소</button>
      </div>
    ) : (
      <div className="memoView" onClick={() => setEditing(true)} title="클릭해서 메모 수정">
        {memo ? <span className="memoText">📝 {memo}</span> : <span className="memoAdd">＋ 메모 추가</span>}
      </div>
    );
}

export default function FanSearch({ coinLabel = '코인', isAdmin = false, allViewers = null }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('upbo');
  // 관리자면 전체 목록으로 시작, 팬이면 검색해야 보임(null)
  const [results, setResults] = useState(allViewers);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState('');

  function showAll() {
    setQ('');
    setSearched('');
    setResults(allViewers);
  }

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
      <p className="secLabel">{isAdmin ? '전체 업보 (관리자)' : '내 업보 확인'}</p>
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
        {isAdmin && (
          <button type="button" className="btn ghost" onClick={showAll}>전체 보기</button>
        )}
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
            results.map((v) => {
              const remain = v.items.reduce((s, it) => s + it.remain, 0);
              return (
                <div className="fanViewer" key={v.id}>
                  <div className="fvHead">
                    <div><span className="lnick">{v.nick}</span><span className="lid">({v.id})</span></div>
                    <span className="fvRemain">잔여 {remain}</span>
                  </div>
                  {v.items.length === 0 ? (
                    <div className="muted" style={{ padding: '6px 0' }}>남은 업보 없음 🎉</div>
                  ) : (
                    v.items.map((it) => (
                      <div className="fvItem" key={it.name}>
                        <span className={`badge ${it.remain === 0 ? 'done' : ''}`}>
                          {it.name}{it.remain > 0 ? ` ×${it.remain}` : ' 완료'}
                        </span>
                        <MemoRow viewerId={v.id} itemName={it.name} initial={it.memo} isAdmin={isAdmin} />
                      </div>
                    ))
                  )}
                </div>
              );
            })
          )}
        </>
      )}
    </section>
  );
}
