// ============================================================
//  MAIN 월드 주입 스크립트 (document_start)
//  위플랩 페이지의 WebSocket / XHR / fetch 를 감싸서
//  룰렛 관련 이벤트를 content.js 로 넘깁니다.
// ============================================================
(function () {
  'use strict';

  function post(evt) {
    try {
      window.postMessage({ __wfupbo: true, evt }, '*');
    } catch (e) {}
  }

  // urlencoded 바디 → 객체
  function parseForm(body) {
    if (!body || typeof body !== 'string') return null;
    if (body[0] === '{') {
      try { return JSON.parse(body); } catch { return null; }
    }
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

  // ---------- WebSocket (socket.io 프레임) ----------
  try {
    const OrigWS = window.WebSocket;
    const WrappedWS = function (url, protocols) {
      const ws = protocols === undefined ? new OrigWS(url) : new OrigWS(url, protocols);
      try {
        ws.addEventListener('message', function (ev) {
          const data = ev.data;
          if (typeof data !== 'string') return;
          if (data.slice(0, 2) !== '42') return;         // socket.io EVENT
          if (data.indexOf('roulette') < 0) return;        // 룰렛 관련만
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

  // ---------- XMLHttpRequest ----------
  try {
    const OrigOpen = XMLHttpRequest.prototype.open;
    const OrigSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      this.__wf = { method, url };
      return OrigOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (body) {
      try {
        const info = this.__wf || {};
        const kind = looksRelevant(info.url, body);
        if (kind) post({ source: kind, url: info.url, method: info.method, body: parseForm(body) });
      } catch (e) {}
      return OrigSend.apply(this, arguments);
    };
  } catch (e) {}

  // ---------- fetch ----------
  try {
    const OrigFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url);
        const body = init && init.body;
        const bodyStr = typeof body === 'string' ? body : '';
        const kind = looksRelevant(url, bodyStr);
        if (kind) post({ source: kind, url, method: (init && init.method) || 'GET', body: parseForm(bodyStr) });
      } catch (e) {}
      return OrigFetch.apply(this, arguments);
    };
  } catch (e) {}

  console.log('[업보 수집기] 위플랩 페이지 감시 시작');
})();
