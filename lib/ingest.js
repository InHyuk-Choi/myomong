import crypto from 'crypto';
import { supabaseAdmin } from './supabase';

// 위플랩 time 값을 ISO 로 정규화.
// - 숫자(초/밀리초) 또는 "YYYY-MM-DD HH:MM:SS"(KST) 모두 지원.
function normTime(t) {
  if (t == null || t === '') return null;
  const n = Number(t);
  if (!Number.isNaN(n) && n > 0) {
    const ms = n < 1e12 ? n * 1000 : n; // 10자리=초, 13자리=밀리초
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const str = String(t).trim();
  // "2026-10-21 14:03:00" → KST 로 간주
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(str)) {
    const iso = str.replace(' ', 'T') + (/[+Z]/.test(str) ? '' : '+09:00');
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// 확장프로그램이 넘긴 이벤트에서 "룰렛 당첨"을 뽑아냄. 아니면 null.
export function parseWin(ev) {
  const b = ev?.body && typeof ev.body === 'object' ? ev.body : null;
  if (!b) return null;

  // 1) /api/bot.php 의 roulette_msg (가장 깔끔한 완성형 기록)
  if (b.type === 'roulette_msg' && (b.value || b.uid)) {
    return {
      viewer_id: String(b.uid || b.bid || '').trim(),
      viewer_nick: String(b.uname || b.uid || '').trim(),
      item_name: String(b.value || '').trim(),
      prob: b.percent === '' || b.percent == null ? null : Number(b.percent),
      amount: b.amount == null || b.amount === '' ? null : Number(b.amount),
      won_at: normTime(b.time),
      roulette_name: '',
      qty: 1,
    };
  }

  // 2) 소켓 msg 안에 roulette_result 가 실려오는 경우 (관찰되면 확장)
  const d = b.data && typeof b.data === 'object' ? b.data : b;
  if (b.roulette_result || b.rouletteResult) {
    const winner = b.roulette_result || b.rouletteResult?.data;
    if (winner) {
      return {
        viewer_id: String(d.id || d.uid || d.bjid || '').trim(),
        viewer_nick: String(d.name || d.uname || '').trim(),
        item_name: String(winner).trim(),
        prob: b.roulette_percent == null ? null : Number(b.roulette_percent),
        amount: d.value == null ? null : Number(d.value),
        won_at: normTime(d.time),
        roulette_name: '',
        qty: 1,
      };
    }
  }

  return null;
}

// 당첨 1건을 wins 에 멱등 저장. { inserted, duplicate } 반환.
export async function insertWin(row) {
  if (!row || !row.viewer_id || !row.item_name) {
    return { ok: false, reason: 'missing_fields' };
  }
  const basis = [
    row.viewer_id, row.won_at || '', row.roulette_name || '',
    row.item_name, row.amount ?? '',
  ].join('|');
  const dedupe_key = crypto.createHash('sha1').update(basis).digest('hex');

  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('wins')
    .upsert({ ...row, dedupe_key }, { onConflict: 'dedupe_key', ignoreDuplicates: true })
    .select();
  if (error) return { ok: false, reason: error.message };
  const inserted = data && data.length > 0;
  return { ok: true, inserted, duplicate: !inserted };
}
