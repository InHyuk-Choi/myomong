'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminClient({ slug, tables, wins, viewers }) {
  const router = useRouter();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.refresh();
  }

  return (
    <>
      <div className="adminbar">
        <h1 style={{ fontSize: 18, flex: 1 }}>{slug} · 관리자</h1>
        <a className="btn ghost" href={`/${slug}`}>팬 화면 보기</a>
        <button className="btn ghost" onClick={logout}>로그아웃</button>
      </div>

      <RouletteSection tables={tables} router={router} />
      <AddWinSection tables={tables} wins={wins} router={router} />
      <DeliverySection viewers={viewers} router={router} />
    </>
  );
}

/* ---------------- 룰렛표 ---------------- */
function RouletteSection({ tables, router }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function add() {
    // 텍스트 각 줄 "상품이름, 확률" 을 파싱
    const items = text
      .split('\n')
      .map((line) => {
        const i = line.lastIndexOf(',');
        if (i < 0) return null;
        const nm = line.slice(0, i).trim();
        const prob = Number(line.slice(i + 1).trim());
        if (!nm || Number.isNaN(prob)) return null;
        return { name: nm, prob };
      })
      .filter(Boolean);

    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/roulette', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setName('');
      setText('');
      setMsg({ ok: true, t: `룰렛표 저장됨 · 상품 ${items.length}개` });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function del(id) {
    if (!confirm('이 룰렛표를 삭제할까요?')) return;
    await fetch(`/api/roulette?id=${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <section className="card">
      <h2 className="sec">룰렛표</h2>
      {tables.length === 0 ? (
        <p className="msg">아직 등록된 룰렛표가 없어요.</p>
      ) : (
        tables.map((t) => (
          <div key={t.id} style={{ marginBottom: 8 }}>
            <b>{t.name}</b>{' '}
            <span className="msg">상품 {t.items?.length || 0}개</span>{' '}
            <button className="btn ghost" style={{ padding: '2px 8px' }} onClick={() => del(t.id)}>
              삭제
            </button>
            <div className="items" style={{ marginTop: 4 }}>
              {(t.items || []).map((it) => (
                <span className="chip" key={it.name}>
                  {it.name} <span className="q">{it.prob}%</span>
                </span>
              ))}
            </div>
          </div>
        ))
      )}

      <h2 className="sec">＋ 룰렛표 추가</h2>
      <label className="field">
        룰렛 이름
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 방셀 룰렛" />
      </label>
      <label className="field">
        상품 목록 (한 줄에 "이름, 확률")
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'🫧E 여친츠, 1\n🤍상단 배너, 0.5\n애교송, 2'}
        />
      </label>
      <button className="btn" disabled={busy || !name} onClick={add}>
        {busy ? '저장 중…' : '룰렛표 저장'}
      </button>
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}
    </section>
  );
}

/* ---------------- 당첨 추가 ---------------- */
function AddWinSection({ tables, wins, router }) {
  const allItems = useMemo(() => {
    const m = new Map();
    for (const t of tables) for (const it of t.items || []) {
      if (!m.has(it.name)) m.set(it.name, { ...it, roulette: t.name });
    }
    return [...m.values()];
  }, [tables]);

  const [f, setF] = useState({
    viewer_id: '', viewer_nick: '', roulette_name: '', item_name: '',
    prob: '', amount: '', qty: 1, won_at: '',
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  function set(k, v) { setF((p) => ({ ...p, [k]: v })); }

  function pickItem(nm) {
    const it = allItems.find((x) => x.name === nm);
    setF((p) => ({
      ...p,
      item_name: nm,
      prob: it ? it.prob : p.prob,
      roulette_name: it ? it.roulette : p.roulette_name,
    }));
  }

  async function add() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/wins', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...f, won_at: f.won_at || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setMsg({ ok: true, t: data.duplicate ? '이미 있는 기록이에요(중복 무시).' : '당첨 기록 추가됨!' });
      setF((p) => ({ ...p, item_name: '', prob: '', amount: '', qty: 1 }));
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id) {
    if (!confirm('이 당첨 기록을 취소할까요?')) return;
    await fetch('/api/wins/cancel', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <section className="card">
      <h2 className="sec">＋ 당첨 기록 추가 (손 입력)</h2>
      <div className="row">
        <label className="field" style={{ flex: 2 }}>
          시청자 ID <input value={f.viewer_id} onChange={(e) => set('viewer_id', e.target.value)} placeholder="SOOP 아이디" />
        </label>
        <label className="field" style={{ flex: 2 }}>
          닉네임 <input value={f.viewer_nick} onChange={(e) => set('viewer_nick', e.target.value)} placeholder="보여줄 이름" />
        </label>
      </div>
      <div className="row">
        <label className="field" style={{ flex: 3 }}>
          당첨 상품
          {allItems.length > 0 ? (
            <select value={f.item_name} onChange={(e) => pickItem(e.target.value)}>
              <option value="">— 선택 또는 아래에 직접 입력 —</option>
              {allItems.map((it) => (
                <option key={it.name} value={it.name}>{it.name} · {it.prob}%</option>
              ))}
            </select>
          ) : null}
          <input
            style={{ marginTop: 6 }}
            value={f.item_name}
            onChange={(e) => set('item_name', e.target.value)}
            placeholder="직접 입력"
          />
        </label>
        <label className="field">
          확률(%) <input value={f.prob} onChange={(e) => set('prob', e.target.value)} inputMode="decimal" placeholder="예: 1" />
        </label>
      </div>
      <div className="row">
        <label className="field">
          별풍선 <input value={f.amount} onChange={(e) => set('amount', e.target.value)} inputMode="numeric" placeholder="예: 33" />
        </label>
        <label className="field">
          수량 <input value={f.qty} onChange={(e) => set('qty', e.target.value)} inputMode="numeric" />
        </label>
        <label className="field">
          후원 날짜 <input type="date" value={f.won_at} onChange={(e) => set('won_at', e.target.value)} />
        </label>
      </div>
      <button className="btn" disabled={busy || !f.viewer_id || !f.item_name} onClick={add}>
        {busy ? '저장 중…' : '당첨 기록 추가'}
      </button>
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}

      <h2 className="sec">최근 당첨 기록</h2>
      {wins.length === 0 ? (
        <p className="msg">아직 없어요.</p>
      ) : (
        <table>
          <thead>
            <tr><th>시청자</th><th>상품</th><th>확률</th><th>수량</th><th></th></tr>
          </thead>
          <tbody>
            {wins.slice(0, 50).map((w) => (
              <tr key={w.id}>
                <td>{w.viewer_nick}<br /><span className="msg">{w.viewer_id}</span></td>
                <td>{w.item_name}</td>
                <td>{w.prob ?? '-'}%</td>
                <td>{w.qty}</td>
                <td>
                  <button className="btn ghost" style={{ padding: '2px 8px' }} onClick={() => cancel(w.id)}>
                    취소
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/* ---------------- 배송 처리 ---------------- */
function DeliverySection({ viewers, router }) {
  // 로컬 입력 상태: key = viewer_id|item_name -> done_count
  const [vals, setVals] = useState(() => {
    const o = {};
    for (const v of viewers) for (const it of v.items) o[`${v.id}|${it.name}`] = it.done;
    return o;
  });
  const [savingKey, setSavingKey] = useState(null);
  const [msg, setMsg] = useState(null);

  async function save(viewer_id, item_name, max) {
    const key = `${viewer_id}|${item_name}`;
    let done = Math.max(0, Math.min(Number(vals[key]) || 0, max));
    setSavingKey(key);
    setMsg(null);
    try {
      const res = await fetch('/api/delivery', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ viewer_id, item_name, done_count: done }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setMsg({ ok: true, t: '저장됨' });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <section className="card">
      <h2 className="sec">배송 처리 (해준 개수 입력)</h2>
      <p className="msg">
        당첨 개수 중 실제로 해준 개수를 숫자로 넣고 저장하세요. 체크가 아니라 숫자입니다.
      </p>
      {viewers.length === 0 ? (
        <p className="msg">처리할 업보 기록이 없어요.</p>
      ) : (
        viewers.map((v) => (
          <div key={v.id} className="viewer">
            <div className="head">
              <div><span className="nick">{v.nick}</span><span className="vid">{v.id}</span></div>
            </div>
            <table>
              <tbody>
                {v.items.map((it) => {
                  const key = `${v.id}|${it.name}`;
                  return (
                    <tr key={it.name}>
                      <td>{it.name}</td>
                      <td style={{ width: 70 }}>총 {it.qty}</td>
                      <td className="num">
                        <input
                          className="num"
                          inputMode="numeric"
                          value={vals[key] ?? 0}
                          onChange={(e) => setVals((p) => ({ ...p, [key]: e.target.value }))}
                        />
                      </td>
                      <td style={{ width: 80 }}>
                        <button
                          className="btn ghost"
                          style={{ padding: '4px 10px' }}
                          disabled={savingKey === key}
                          onClick={() => save(v.id, it.name, it.qty)}
                        >
                          {savingKey === key ? '…' : '저장'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))
      )}
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}
    </section>
  );
}
