// ISOLATED 월드: MAIN 월드(inject.js)가 window.postMessage 로 보낸
// 이벤트를 받아 background 로 넘깁니다.
window.addEventListener('message', function (e) {
  if (e.source !== window) return;
  const d = e.data;
  if (!d || d.__wfupbo !== true || !d.evt) return;
  try {
    chrome.runtime.sendMessage({ type: 'wf-capture', evt: d.evt });
  } catch (err) {}
});
