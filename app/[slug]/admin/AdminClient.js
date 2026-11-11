'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/* ---------- 업로드 헬퍼: 올리기 전에 캔버스로 용량을 줄임 ---------- */
async function resizeImage(file, maxDim = 1600, quality = 0.85) {
  const dataUrl = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = dataUrl;
  });
  let { width, height } = img;
  if (Math.max(width, height) > maxDim) {
    const s = maxDim / Math.max(width, height);
    width = Math.round(width * s);
    height = Math.round(height * s);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(img, 0, 0, width, height);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
  return new File([blob], 'img.webp', { type: 'image/webp' });
}

async function uploadFile(file) {
  let toSend = file;
  try {
    toSend = await resizeImage(file);
  } catch {
    /* 리사이즈 실패하면 원본으로 */
  }
  const fd = new FormData();
  fd.append('file', toSend);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || '업로드 실패');
  return data.url;
}

export default function AdminClient({ slug, tables, wins, viewers, settings }) {
  const router = useRouter();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.refresh();
  }

  return (
    <>
      <div className="adminbar">
        <h1>{slug} · 관리자</h1>
        <a className="btn ghost" href={`/${slug}`}>팬 화면 보기</a>
        <button className="btn ghost" onClick={logout}>로그아웃</button>
      </div>

      <RulesSection settings={settings} router={router} />
      <ShowcaseSection settings={settings} router={router} />
      <WeflabSection settings={settings} router={router} />
      <RouletteSection tables={tables} router={router} />
      <AddWinSection tables={tables} wins={wins} router={router} />
      <DeliverySection viewers={viewers} router={router} />
    </>
  );
}

/* ---------------- 업보 규칙 · 코인 · 공지 ---------------- */
function RulesSection({ settings, router }) {
  const [notice, setNotice] = useState(settings?.notice || '');
  const [keywords, setKeywords] = useState(settings?.upbo_keywords || '');
  const [coin, setCoin] = useState(settings?.coin_keyword || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ notice, upbo_keywords: keywords, coin_keyword: coin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setMsg({ ok: true, t: '저장됨! 팬 화면에 바로 반영돼요.' });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <h2 className="sec">업보 규칙 · 코인 · 공지</h2>

      <label className="field" style={{ marginTop: 6 }}>
        업보로 칠 단어 (한 줄에 하나)
      </label>
      <textarea rows={5} value={keywords} onChange={(e) => setKeywords(e.target.value)}
        placeholder={'방셀\n똥글\n단컷'} />
      <p className="msg">
        상품 이름에 이 단어가 들어가면 업보로 집계돼요. (확률 몇 %인지는 상관없음)
        비워두면 옛 방식(6% 이하)으로 동작해요.
      </p>

      <label className="field" style={{ marginTop: 14 }}>코인 단어 (예: 묭코인)</label>
      <input value={coin} onChange={(e) => setCoin(e.target.value)} placeholder="묭코인" />
      <p className="msg">이 단어가 들어간 당첨은 업보 대신 <b>코인 개수</b>로 쌓여요.</p>

      <label className="field" style={{ marginTop: 14 }}>공지사항</label>
      <textarea rows={4} value={notice} onChange={(e) => setNotice(e.target.value)}
        placeholder="팬 화면 위쪽과 오른쪽에 보여줄 공지" />

      <div style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={busy}>
          {busy ? '저장 중…' : '규칙 · 공지 저장'}
        </button>
      </div>
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}
    </section>
  );
}

/* ---------------- 꾸미기 (배너) ---------------- */
function ShowcaseSection({ settings, router }) {
  const [banner, setBanner] = useState(settings?.banner_url || '');
  const [station, setStation] = useState(settings?.station_url || '');
  const [tagline, setTagline] = useState(settings?.tagline || '');
  const [leftBanner, setLeftBanner] = useState(settings?.left_banner_url || '');
  const [leftLink, setLeftLink] = useState(settings?.left_banner_link || '');
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(null); // 'banner' | 'left'
  const [msg, setMsg] = useState(null);

  const bannerInput = useRef(null);
  const leftInput = useRef(null);

  async function onBannerPick(files) {
    const f = files?.[0];
    if (!f) return;
    setUp('banner'); setMsg(null);
    try {
      const url = await uploadFile(f);
      setBanner(url);
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setUp(null); }
  }

  async function onLeftPick(files) {
    const f = files?.[0];
    if (!f) return;
    setUp('left'); setMsg(null);
    try {
      const url = await uploadFile(f);
      setLeftBanner(url);
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setUp(null); }
  }

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          banner_url: banner, station_url: station, tagline,
          left_banner_url: leftBanner, left_banner_link: leftLink,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setMsg({ ok: true, t: '꾸미기 저장됨! 팬 화면에 바로 반영돼요.' });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <h2 className="sec">꾸미기 — 배너</h2>

      {/* 상단 배너 */}
      <label className="field">상단 배너 이미지 (권장 1200 × 400 · 가로형)</label>
      <input ref={bannerInput} type="file" accept="image/*" hidden
        onChange={(e) => { onBannerPick(e.target.files); e.target.value = ''; }} />
      {banner ? (
        <div className="thumbRow">
          <div className="thumb bannerThumb">
            <img src={banner} alt="배너" />
            <button className="del" onClick={() => setBanner('')} aria-label="삭제">×</button>
          </div>
        </div>
      ) : (
        <div className="dropzone"
          onClick={() => bannerInput.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
          onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
          onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drag'); onBannerPick(e.dataTransfer.files); }}
        >
          여기에 배너 이미지를 끌어다 놓거나 클릭해서 선택
        </div>
      )}
      {up === 'banner' && <p className="uploading">배너 올리는 중…</p>}

      <label className="field" style={{ marginTop: 14 }}>배너 클릭 시 이동할 주소 (선택)</label>
      <input value={station} onChange={(e) => setStation(e.target.value)}
        placeholder="예: https://www.sooplive.com/station/아이디" />

      <label className="field" style={{ marginTop: 14 }}>제목 밑 한 줄 문구 (선택)</label>
      <input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={200}
        placeholder="비우면 기본 문구가 보여요" />

      {/* 왼쪽 세로 배너 (오른쪽 자리는 공지로 쓰여요) */}
      <label className="field" style={{ marginTop: 16 }}>
        왼쪽 세로 배너 (권장 300 × 900 · 세로형 · 넓은 화면에서만 보임)
      </label>
      <input ref={leftInput} type="file" accept="image/*" hidden
        onChange={(e) => { onLeftPick(e.target.files); e.target.value = ''; }} />
      {leftBanner ? (
        <div className="thumb bannerThumb" style={{ height: 180, maxWidth: 160 }}>
          <img src={leftBanner} alt="왼쪽 배너" />
          <button className="del" onClick={() => setLeftBanner('')} aria-label="삭제">×</button>
        </div>
      ) : (
        <div className="dropzone" onClick={() => leftInput.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
          onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
          onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drag'); onLeftPick(e.dataTransfer.files); }}>
          여기에 세로 배너 이미지를 끌어다 놓거나 클릭해서 선택
        </div>
      )}
      {up === 'left' && <p className="uploading">올리는 중…</p>}
      <input style={{ marginTop: 8 }} value={leftLink} onChange={(e) => setLeftLink(e.target.value)}
        placeholder="클릭 시 이동 주소 (선택)" />

      <div style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={busy || up}>
          {busy ? '저장 중…' : '꾸미기 저장'}
        </button>
      </div>
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}
    </section>
  );
}

/* ---------------- 위플랩 연동 주소 ---------------- */
function WeflabSection({ settings, router }) {
  const [alertUrl, setAlertUrl] = useState(settings?.weflab_alert_url || '');
  const [rouletteUrl, setRouletteUrl] = useState(settings?.weflab_roulette_url || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          weflab_alert_url: alertUrl.trim(),
          weflab_roulette_url: rouletteUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || '저장 실패');
      setMsg({ ok: true, t: '위플랩 주소 저장됨!' });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setBusy(false); }
  }

  function copy(v) {
    if (!v) return;
    navigator.clipboard?.writeText(v).then(
      () => setMsg({ ok: true, t: '복사됨!' }),
      () => {},
    );
  }

  return (
    <section className="card">
      <h2 className="sec">위플랩 연동 주소</h2>
      <p className="msg">
        위플랩 주소가 바뀌면 여기만 고치면 돼요. (방송 중에 열어둘 <b>후원알림</b> 주소를 보관하는 메모 겸 용도)
      </p>

      <label className="field" style={{ marginTop: 10 }}>후원알림 주소 (크롬에 열어두는 페이지)</label>
      <div className="row" style={{ alignItems: 'center' }}>
        <input style={{ flex: 1 }} value={alertUrl} onChange={(e) => setAlertUrl(e.target.value)}
          placeholder="예: https://weflab.com/page/xxxxxxxx" />
        <button className="btn ghost" style={{ padding: '7px 12px' }}
          onClick={() => copy(alertUrl)} disabled={!alertUrl}>복사</button>
        {alertUrl && (
          <a className="btn ghost" style={{ padding: '7px 12px' }}
            href={alertUrl} target="_blank" rel="noopener noreferrer">열기</a>
        )}
      </div>

      <label className="field" style={{ marginTop: 14 }}>룰렛확률 주소 (참고용)</label>
      <div className="row" style={{ alignItems: 'center' }}>
        <input style={{ flex: 1 }} value={rouletteUrl} onChange={(e) => setRouletteUrl(e.target.value)}
          placeholder="예: https://weflab.com/user/xxxxxxxx" />
        <button className="btn ghost" style={{ padding: '7px 12px' }}
          onClick={() => copy(rouletteUrl)} disabled={!rouletteUrl}>복사</button>
        {rouletteUrl && (
          <a className="btn ghost" style={{ padding: '7px 12px' }}
            href={rouletteUrl} target="_blank" rel="noopener noreferrer">열기</a>
        )}
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="btn" onClick={save} disabled={busy}>
          {busy ? '저장 중…' : '위플랩 주소 저장'}
        </button>
      </div>
      {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</p>}
    </section>
  );
}

/* ---------------- 룰렛표 ---------------- */
function RouletteSection({ tables, router }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function add() {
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
      <h2 className="sec">룰렛표 (선택 · 손 입력 편하라고)</h2>
      {tables.length === 0 ? (
        <p className="msg">아직 등록된 룰렛표가 없어요. (없어도 자동 수집은 됩니다)</p>
      ) : (
        tables.map((t) => (
          <div key={t.id} style={{ marginBottom: 10 }}>
            <b>{t.name}</b>{' '}
            <span className="msg">상품 {t.items?.length || 0}개</span>{' '}
            <button className="btn ghost" style={{ padding: '3px 10px' }} onClick={() => del(t.id)}>
              삭제
            </button>
            <div className="items" style={{ marginTop: 6 }}>
              {(t.items || []).map((it) => (
                <span className="chip" key={it.name}>
                  <span className="name">{it.name}</span> <span className="q">{it.prob}%</span>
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

/* ---------------- 당첨 추가 + 메모 ---------------- */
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

  // 목록을 로컬 상태로 둬서 취소/메모가 즉시 반영됨.
  const [rows, setRows] = useState(wins);
  useEffect(() => { setRows(wins); }, [wins]);

  // 메모 입력값 (id별)
  const [memoVals, setMemoVals] = useState({});
  useEffect(() => {
    const o = {};
    for (const w of wins) o[w.id] = w.memo || '';
    setMemoVals(o);
  }, [wins]);
  const [memoSaving, setMemoSaving] = useState(null);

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
    const prev = rows;
    setRows((r) => r.filter((w) => w.id !== id)); // 화면에서 즉시 제거
    try {
      const res = await fetch('/api/wins/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setRows(prev);
      setMsg({ ok: false, t: '취소 실패 — 다시 시도해 주세요.' });
    }
  }

  async function saveMemo(id) {
    setMemoSaving(id);
    try {
      const res = await fetch('/api/wins/memo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, memo: memoVals[id] || '' }),
      });
      if (!res.ok) throw new Error();
      setRows((r) => r.map((w) => (w.id === id ? { ...w, memo: memoVals[id] || '' } : w)));
      setMsg({ ok: true, t: '메모 저장됨' });
      router.refresh();
    } catch {
      setMsg({ ok: false, t: '메모 저장 실패' });
    } finally {
      setMemoSaving(null);
    }
  }

  return (
    <section className="card">
      <h2 className="sec">＋ 당첨 기록 추가 (손 입력)</h2>
      <div className="row">
        <label className="field" style={{ flex: 2 }}>
          시청자 ID <input value={f.viewer_id} onChange={(e) => set('viewer_id', e.target.value)} placeholder="아이디" />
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
            placeholder="직접 입력 (예: 방셀)"
          />
        </label>
        <label className="field">
          확률(%) <input value={f.prob} onChange={(e) => set('prob', e.target.value)} inputMode="decimal" placeholder="비우면 확정" />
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

      <h2 className="sec">최근 당첨 기록 (메모 가능)</h2>
      {rows.length === 0 ? (
        <p className="msg">아직 없어요.</p>
      ) : (
        <table>
          <thead>
            <tr><th>시청자</th><th>상품</th><th>확률</th><th>수량</th><th>메모</th><th></th></tr>
          </thead>
          <tbody>
            {rows.slice(0, 50).map((w) => (
              <tr key={w.id}>
                <td>{w.viewer_nick}<br /><span className="msg">{w.viewer_id}</span></td>
                <td>{w.item_name}</td>
                <td>{w.prob ?? '-'}%</td>
                <td>{w.qty}</td>
                <td style={{ minWidth: 160 }}>
                  <div className="row" style={{ gap: 6, alignItems: 'center' }}>
                    <input
                      style={{ flex: 1, minWidth: 90 }}
                      value={memoVals[w.id] ?? ''}
                      onChange={(e) => setMemoVals((p) => ({ ...p, [w.id]: e.target.value }))}
                      placeholder="메모"
                    />
                    <button className="btn ghost" style={{ padding: '4px 9px' }}
                      disabled={memoSaving === w.id} onClick={() => saveMemo(w.id)}>
                      {memoSaving === w.id ? '…' : '저장'}
                    </button>
                  </div>
                </td>
                <td>
                  <button className="btn ghost" style={{ padding: '3px 10px' }} onClick={() => cancel(w.id)}>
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
  const withUpbo = viewers.filter((v) => v.items.length > 0);
  const [vals, setVals] = useState(() => {
    const o = {};
    for (const v of withUpbo) for (const it of v.items) o[`${v.id}|${it.name}`] = it.done;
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
      {withUpbo.length === 0 ? (
        <p className="msg">처리할 업보 기록이 없어요.</p>
      ) : (
        withUpbo.map((v) => (
          <div key={v.id} className="viewer">
            <div className="head">
              <div><span className="nick">{v.nick}</span><span className="vid">({v.id})</span></div>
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
                          style={{ padding: '5px 12px' }}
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
