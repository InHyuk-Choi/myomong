// 서비스 워커: content.js 가 넘긴 이벤트를 우리 서버 /api/capture 로 전송.
const DEFAULTS = { serverUrl: '', token: '', enabled: true };

async function getCfg() {
  const c = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...c };
}

async function bumpStat(patch) {
  const s = await chrome.storage.local.get({ stat: { sent: 0, win: 0, err: 0, last: '', lastEvt: null } });
  const stat = s.stat;
  if (patch.sent) stat.sent += patch.sent;
  if (patch.win) stat.win += patch.win;
  if (patch.err) stat.err += patch.err;
  if (patch.last) stat.last = patch.last;
  if (patch.lastEvt) stat.lastEvt = patch.lastEvt;
  await chrome.storage.local.set({ stat });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'wf-capture') return;
  (async () => {
    const cfg = await getCfg();
    await bumpStat({ last: new Date().toISOString(), lastEvt: msg.evt });
    if (!cfg.enabled || !cfg.serverUrl || !cfg.token) return;

    const base = cfg.serverUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(base + '/api/capture', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-ingest-token': cfg.token },
        body: JSON.stringify(msg.evt),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        await bumpStat({ sent: 1, win: data.inserted ? 1 : 0 });
      } else {
        await bumpStat({ err: 1 });
      }
    } catch (e) {
      await bumpStat({ err: 1 });
    }
  })();
  return false;
});
