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

      <ShowcaseSection settings={settings} router={router} />
      <WeflabSection settings={settings} router={router} />
      <RouletteSection tables={tables} router={router} />
      <AddWinSection tables={tables} wins={wins} router={router} />
      <DeliverySection viewers={viewers} router={router} />
    </>
  );
}

/* ---------------- 꾸미기 (배너/갤러리/문구) ---------------- */
function ShowcaseSection({ settings, router }) {
  const [banner, setBanner] = useState(settings?.banner_url || '');
  const [station, setStation] = useState(settings?.station_url || '');
  const [tagline, setTagline] = useState(settings?.tagline || '');
  const [gallery, setGallery] = useState(settings?.gallery || []);
  const [leftBanner, setLeftBanner] = useState(settings?.left_banner_url || '');
  const [leftLink, setLeftLink] = useState(settings?.left_banner_link || '');
  const [rightBanner, setRightBanner] = useState(settings?.right_banner_url || '');
  const [rightLink, setRightLink] = useState(settings?.right_banner_link || '');
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(null); // 'banner' | 'gallery' | 'left' | 'right'
  const [msg, setMsg] = useState(null);

  const bannerInput = useRef(null);
  const galleryInput = useRef(null);
  const leftInput = useRef(null);
  const rightInput = useRef(null);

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

  async function onSidePick(which, files) {
    const f = files?.[0];
    if (!f) return;
    setUp(which); setMsg(null);
    try {
      const url = await uploadFile(f);
      if (which === 'left') setLeftBanner(url);
      else setRightBanner(url);
    } catch (e) {
      setMsg({ ok: false, t: e.message });
    } finally { setUp(null); }
  }

  async function onGalleryPick(files) {
    const arr = Array.from(files || []);
    if (arr.length === 0) return;
    setUp('gallery'); setMsg(null);
    try {
      const urls = [];
      for (const f of arr) urls.push(await uploadFile(f));
      setGallery((g) => [...g, ...urls].slice(0, 20));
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
          banner_url: banner, station_url: station, tagline, gallery,
          left_banner_url: leftBanner, left_banner_link: leftLink,
          right_banner_url: rightBanner, right_banner_link: rightLink,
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
      <h2 className="sec">꾸미기 — 배너 · 갤러리</h2>

      {/* 배너 */}
      <label className="field">상단 배너 이미지</label>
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

      {/* 좌우 세로 배너 */}
      <label className="field" style={{ marginTop: 16 }}>
        좌우 세로 배너 (넓은 화면에서만 양옆에 보여요)
      </label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <input ref={leftInput} type="file" accept="image/*" hidden
            onChange={(e) => { onSidePick('left', e.target.files); e.target.value = ''; }} />
          {leftBanner ? (
            <div className="thumb bannerThumb" style={{ height: 150 }}>
              <img src={leftBanner} alt="왼쪽 배너" />
              <button className="del" onClick={() => setLeftBanner('')} aria-label="삭제">×</button>
            </div>
          ) : (
            <div className="dropzone" onClick={() => leftInput.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
              onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
              onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drag'); onSidePick('left', e.dataTransfer.files); }}>
              ← 왼쪽 배너
            </div>
          )}
          {up === 'left' && <p className="uploading">올리는 중…</p>}
          <input style={{ marginTop: 8 }} value={leftLink} onChange={(e) => setLeftLink(e.target.value)}
            placeholder="클릭 시 이동 주소 (선택)" />
        </div>
        <div style={{ flex: 1 }}>
          <input ref={rightInput} type="file" accept="image/*" hidden
            onChange={(e) => { onSidePick('right', e.target.files); e.target.value = ''; }} />
          {rightBanner ? (
            <div className="thumb bannerThumb" style={{ height: 150 }}>
              <img src={rightBanner} alt="오른쪽 배너" />
              <button className="del" onClick={() => setRightBanner('')} aria-label="삭제">×</button>
            </div>
          ) : (
            <div className="dropzone" onClick={() => rightInput.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
              onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
              onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drag'); onSidePick('right', e.dataTransfer.files); }}>
              오른쪽 배너 →
            </div>
          )}
          {up === 'right' && <p className="uploading">올리는 중…</p>}
          <input style={{ marginTop: 8 }} value={rightLink} onChange={(e) => setRightLink(e.target.value)}
            placeholder="클릭 시 이동 주소 (선택)" />
        </div>
      </div>

      {/* 갤러리 */}
      <label className="field" style={{ marginTop: 16 }}>갤러리 이미지 (여러 장)</label>
      <input ref={galleryInput} type="file" accept="image/*" multiple hidden
        onChange={(e) => { onGalleryPick(e.target.files); e.target.value = ''; }} />
      <div className="dropzone"
        onClick={() => galleryInput.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
        onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
        onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drag'); onGalleryPick(e.dataTransfer.files); }}
      >
        여기에 여러 장 끌어다 놓거나 클릭해서 선택 (최대 20장)
      </div>
      {up === 'gallery' && <p className="uploading">갤러리 올리는 중…</p>}
      {gallery.length > 0 && (
        <div className="thumbRow">
          {gallery.map((url, i) => (
            <div className="thumb" key={i}>
              <img src={url} alt={`갤러리 ${i + 1}`} />
              <button className="del" aria-label="삭제"
                onClick={() => setGallery((g) => g.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
        </div>
      )}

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
      <h2 className="sec">룰렛표</h2>
      {tables.length === 0 ? (
        <p className="msg">아직 등록된 룰렛표가 없어요.</p>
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

  // 서버에서 받은 목록을 로컬 상태로 둬서 취소/추가가 즉시 화면에 반영되게.
  const [rows, setRows] = useState(wins);
  useEffect(() => { setRows(wins); }, [wins]);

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
      router.refresh(); // 팬 화면/집계도 동기화
    } catch {
      setRows(prev); // 실패하면 되돌리기
      setMsg({ ok: false, t: '취소 실패 — 다시 시도해 주세요.' });
    }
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
      {rows.length === 0 ? (
        <p className="msg">아직 없어요.</p>
      ) : (
        <table>
          <thead>
            <tr><th>시청자</th><th>상품</th><th>확률</th><th>수량</th><th></th></tr>
          </thead>
          <tbody>
            {rows.slice(0, 50).map((w) => (
              <tr key={w.id}>
                <td>{w.viewer_nick}<br /><span className="msg">{w.viewer_id}</span></td>
                <td>{w.item_name}</td>
                <td>{w.prob ?? '-'}%</td>
                <td>{w.qty}</td>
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
