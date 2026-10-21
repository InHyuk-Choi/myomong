const $ = (id) => document.getElementById(id);

async function load() {
  const c = await chrome.storage.local.get({ serverUrl: '', token: '', enabled: true });
  $('serverUrl').value = c.serverUrl || '';
  $('token').value = c.token || '';
  $('enabled').checked = c.enabled !== false;
  renderStat();
}

async function renderStat() {
  const s = await chrome.storage.local.get({ stat: { sent: 0, win: 0, err: 0, last: '', lastEvt: null } });
  const st = s.stat;
  const lastTxt = st.last ? new Date(st.last).toLocaleString('ko-KR') : '없음';
  $('stat').innerHTML =
    `전송 <b>${st.sent}</b> · 당첨저장 <b>${st.win}</b> · ` +
    `<span class="${st.err ? 'err' : ''}">오류 ${st.err}</span><br>마지막: ${lastTxt}`;
  $('last').textContent = st.lastEvt ? JSON.stringify(st.lastEvt, null, 1) : '아직 없음';
}

$('save').addEventListener('click', async () => {
  await chrome.storage.local.set({
    serverUrl: $('serverUrl').value.trim(),
    token: $('token').value.trim(),
    enabled: $('enabled').checked,
  });
  $('save').textContent = '저장됨 ✓';
  setTimeout(() => ($('save').textContent = '저장'), 1200);
});

setInterval(renderStat, 2000);
load();
