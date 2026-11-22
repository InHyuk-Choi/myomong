// ============================================================
//  Railway 24시간 자동 수집기
//  - 보이지 않는 브라우저(Chromium)로 위플랩 후원알림 페이지를 열어둠
//  - 룰렛 당첨을 가로채서 우리 사이트 /api/capture 로 전송
//  - 크롬 확장프로그램과 똑같은 로직을, 사람 없이 서버가 24시간 대신 실행
// ============================================================
const { chromium } = require('playwright');

const SERVER_URL = (process.env.SERVER_URL || '').replace(/\/+$/, '');
const INGEST_TOKEN = process.env.INGEST_TOKEN || '';
const ALERT_URL = process.env.ALERT_URL || '';
const RELOAD_MIN = Number(process.env.RELOAD_MIN || 30); // N분마다 페이지 새로고침
const DEBUG = process.env.DEBUG === '1' || String(process.env.DEBUG).toLowerCase() === 'true';

if (!SERVER_URL || !INGEST_TOKEN || !ALERT_URL) {
  console.error('❌ 환경변수 필요: SERVER_URL, INGEST_TOKEN, ALERT_URL');
  process.exit(1);
}

// 페이지 안에서 실행될 "가로채기" 스크립트 (extension/inject.js 와 동일, 전송만 바뀜)
function tap() {
  'use strict';
  function post(evt) { try { if (window.__wfupboReport) window.__wfupboReport(evt); } catch (e) {} }
  function parseForm(body) {
    if (!body || typeof body !== 'string') return null;
    if (body[0] === '{') { try { return JSON.parse(body); } catch { return null; } }
    if (body.indexOf('=') < 0) return null;
    const o = {};
    for (const pair of body.split('&')) {
      const i = pair.indexOf('=');
      if (i < 0) continue;
      o[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
    }
    return o;
  }
  function looksRelevant(urlStr, bodyStr) {
    const u = String(urlStr || '');
    if (u.indexOf('/api/bot.php') >= 0) return 'botphp';
    if (u.indexOf('/api/') >= 0 && /roulette/i.test(String(bodyStr || ''))) return 'xhr';
    return null;
  }
  try {
    const OrigWS = window.WebSocket;
    const WrappedWS = function (url, protocols) {
      const ws = protocols === undefined ? new OrigWS(url) : new OrigWS(url, protocols);
      try {
        ws.addEventListener('message', function (ev) {
          const data = ev.data;
          if (typeof data !== 'string') return;
          if (window.__WF_DEBUG && data.slice(0, 2) === '42') post({ __debug: true, kind: 'ws', raw: data.slice(0, 700) });
          if (data.slice(0, 2) !== '42') return;
          if (data.indexOf('roulette') < 0) return;
          const i = data.indexOf('[');
          if (i < 0) return;
          let arr;
          try { arr = JSON.parse(data.slice(i)); } catch { return; }
          if (!Array.isArray(arr)) return;
          post({ source: 'socket', event: arr[0], body: arr[1], raw: data.slice(0, 4000) });
        });
      } catch (e) {}
      return ws;
    };
    WrappedWS.prototype = OrigWS.prototype;
    WrappedWS.CONNECTING = OrigWS.CONNECTING;
    WrappedWS.OPEN = OrigWS.OPEN;
    WrappedWS.CLOSING = OrigWS.CLOSING;
    WrappedWS.CLOSED = OrigWS.CLOSED;
    window.WebSocket = WrappedWS;
  } catch (e) {}
  try {
    const OrigOpen = XMLHttpRequest.prototype.open;
    const OrigSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) { this.__wf = { method, url }; return OrigOpen.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function (body) {
      try {
        const info = this.__wf || {};
        if (window.__WF_DEBUG && String(info.url || '').indexOf('/api/') >= 0) post({ __debug: true, kind: 'xhr', url: info.url, method: info.method, body: parseForm(body) });
        const kind = looksRelevant(info.url, body);
        if (kind) post({ source: kind, url: info.url, method: info.method, body: parseForm(body) });
      } catch (e) {}
      return OrigSend.apply(this, arguments);
    };
  } catch (e) {}
  try {
    const OrigFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url);
        const body = init && init.body;
        const bodyStr = typeof body === 'string' ? body : '';
        if (window.__WF_DEBUG && String(url || '').indexOf('/api/') >= 0) post({ __debug: true, kind: 'fetch', url, method: (init && init.method) || 'GET', body: parseForm(bodyStr) });
        const kind = looksRelevant(url, bodyStr);
        if (kind) post({ source: kind, url, method: (init && init.method) || 'GET', body: parseForm(bodyStr) });
      } catch (e) {}
      return OrigFetch.apply(this, arguments);
    };
  } catch (e) {}
}

async function send(evt) {
  // 디버그 이벤트는 서버로 안 보내고, Railway 로그에만 찍음
  if (evt && evt.__debug) {
    console.log(new Date().toISOString(), 'DEBUG', evt.kind, evt.url || '', JSON.stringify(evt.body || evt.raw || '').slice(0, 1000));
    return;
  }
  try {
    const res = await fetch(SERVER_URL + '/api/capture', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-ingest-token': INGEST_TOKEN },
      body: JSON.stringify(evt),
    });
    const data = await res.json().catch(() => ({}));
    console.log(new Date().toISOString(), '→ capture', res.status, data.inserted ? '✅ 당첨저장' : (data.ok ? 'ok' : 'fail'));
  } catch (e) {
    console.error('전송 오류:', e.message);
  }
}

async function run() {
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const closed = new Promise((res) => browser.on('disconnected', res));
  const context = await browser.newContext();
  await context.exposeBinding('__wfupboReport', (_src, evt) => send(evt));
  await context.addInitScript(`window.__WF_DEBUG = ${DEBUG}; (${tap.toString()})();`);

  const page = await context.newPage();
  await page.goto(ALERT_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('🟢 감시 시작:', ALERT_URL);

  const iv = setInterval(() => {
    page.reload({ waitUntil: 'domcontentloaded' }).then(
      () => console.log(new Date().toISOString(), '페이지 새로고침'),
      () => {},
    );
  }, 1000 * 60 * RELOAD_MIN);

  await closed;
  clearInterval(iv);
  throw new Error('브라우저 연결 끊김');
}

(async function main() {
  console.log('업보 자동 수집기 시작. 대상:', ALERT_URL, '→', SERVER_URL);
  for (;;) {
    try {
      await run();
    } catch (e) {
      console.error('⚠️ 중단:', e.message, '— 10초 후 재시작');
    }
    await new Promise((r) => setTimeout(r, 10000));
  }
})();
