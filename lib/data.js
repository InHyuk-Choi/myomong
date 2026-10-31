import { supabaseAdmin } from './supabase';

export const THRESHOLD = Number(process.env.THRESHOLD_PERCENT || 6);

// KST 기준 "YYYY-MM" 월 문자열
export function monthKST(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  const kst = new Date(d.getTime() + 9 * 3600 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

// 현재 룰렛표들
export async function getTables() {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('roulette_tables')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// 모든 당첨 + 배송 장부를 읽어 팬 화면용으로 가공
export async function getFanView() {
  const sb = supabaseAdmin();

  const [winsRes, delRes] = await Promise.all([
    sb.from('wins').select('*').eq('canceled', false).order('won_at', { ascending: true }),
    sb.from('deliveries').select('*'),
  ]);
  if (winsRes.error) throw winsRes.error;
  if (delRes.error) throw delRes.error;

  const wins = winsRes.data || [];
  const deliveries = delRes.data || [];

  const doneMap = new Map();
  for (const d of deliveries) {
    doneMap.set(`${d.viewer_id}|${d.item_name}`, d.done_count || 0);
  }

  const viewers = new Map();
  let totalQty = 0;

  for (const w of wins) {
    const isUpbo = w.prob == null || Number(w.prob) <= THRESHOLD;
    if (!isUpbo) continue;

    const qty = w.qty || 1;
    totalQty += qty;

    if (!viewers.has(w.viewer_id)) {
      viewers.set(w.viewer_id, {
        id: w.viewer_id,
        nick: w.viewer_nick || w.viewer_id,
        items: new Map(),
        total: 0,
      });
    }
    const v = viewers.get(w.viewer_id);
    v.nick = w.viewer_nick || v.nick;
    v.total += qty;
    const cur = v.items.get(w.item_name) || { name: w.item_name, prob: w.prob, qty: 0 };
    cur.qty += qty;
    v.items.set(w.item_name, cur);
  }

  let totalDone = 0;
  const viewerList = [];
  for (const v of viewers.values()) {
    const items = [];
    for (const it of v.items.values()) {
      const done = Math.min(doneMap.get(`${v.id}|${it.name}`) || 0, it.qty);
      totalDone += done;
      items.push({ ...it, done, remain: it.qty - done });
    }
    items.sort((a, b) => (a.prob ?? 99) - (b.prob ?? 99));
    viewerList.push({ ...v, items });
  }
  viewerList.sort((a, b) => b.total - a.total);

  return {
    viewers: viewerList,
    total: { quantity: totalQty, delivered: totalDone, remaining: totalQty - totalDone },
    viewerCount: viewerList.length,
    threshold: THRESHOLD,
  };
}

export async function getAllWins() {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('wins')
    .select('*')
    .eq('canceled', false)
    .order('won_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getDeliveries() {
  const sb = supabaseAdmin();
  const { data, error } = await sb.from('deliveries').select('*');
  if (error) throw error;
  return data || [];
}

// 사이트 꾸미기 설정 (배너/갤러리/좌우배너/링크). 테이블 없으면 빈 값 반환.
export async function getSettings() {
  const empty = {
    banner_url: '', station_url: '', tagline: '', gallery: [],
    left_banner_url: '', left_banner_link: '',
    right_banner_url: '', right_banner_link: '',
    weflab_alert_url: '', weflab_roulette_url: '',
  };
  const sb = supabaseAdmin();
  try {
    const { data, error } = await sb
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return empty;
    return {
      banner_url: data.banner_url || '',
      station_url: data.station_url || '',
      tagline: data.tagline || '',
      gallery: Array.isArray(data.gallery) ? data.gallery : [],
      left_banner_url: data.left_banner_url || '',
      left_banner_link: data.left_banner_link || '',
      right_banner_url: data.right_banner_url || '',
      right_banner_link: data.right_banner_link || '',
      weflab_alert_url: data.weflab_alert_url || '',
      weflab_roulette_url: data.weflab_roulette_url || '',
    };
  } catch {
    return empty;
  }
}
