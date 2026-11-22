import { supabaseAdmin } from './supabase';

// (폴백용) 옛 방식 기준 %. 업보 단어가 하나도 없을 때만 사용.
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

// "방셀\n똥글, 단컷" 같은 문자열 → ['방셀','똥글','단컷']
function splitWords(s) {
  return String(s || '')
    .split(/[\n,]/)
    .map((w) => w.trim())
    .filter(Boolean);
}

function includesAny(name, words) {
  const n = String(name || '').toLowerCase();
  return words.some((w) => n.includes(w.toLowerCase()));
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

// 당첨 + 배송장부 + 설정을 읽어 "시청자별"로 묶어서 가공.
// - 업보: 상품이름에 업보 단어가 들어간 당첨 (단어가 없으면 옛 방식 %로 폴백)
// - 코인: 상품이름에 코인 단어(묭코인)가 들어간 당첨 → 개수로 합산
export async function getAdminView() {
  const sb = supabaseAdmin();

  const [winsRes, delRes, setRes] = await Promise.all([
    sb.from('wins').select('*').eq('canceled', false).order('won_at', { ascending: true }),
    sb.from('deliveries').select('*'),
    sb.from('site_settings').select('upbo_keywords, coin_keyword').eq('id', 1).maybeSingle(),
  ]);
  if (winsRes.error) throw winsRes.error;
  if (delRes.error) throw delRes.error;

  const wins = winsRes.data || [];
  const deliveries = delRes.data || [];
  const upboWords = splitWords(setRes.data?.upbo_keywords);
  const coinWord = (setRes.data?.coin_keyword || '').trim();
  const coinWords = coinWord ? [coinWord] : [];

  const doneMap = new Map();
  const memoMap = new Map();
  for (const d of deliveries) {
    doneMap.set(`${d.viewer_id}|${d.item_name}`, d.done_count || 0);
    if (d.memo) memoMap.set(`${d.viewer_id}|${d.item_name}`, d.memo);
  }

  const viewers = new Map();
  let totalQty = 0;
  let totalCoin = 0;

  function ensure(w) {
    if (!viewers.has(w.viewer_id)) {
      viewers.set(w.viewer_id, {
        id: w.viewer_id,
        nick: w.viewer_nick || w.viewer_id,
        items: new Map(),
        coin: 0,
        total: 0,
      });
    }
    const v = viewers.get(w.viewer_id);
    if (w.viewer_nick) v.nick = w.viewer_nick;
    return v;
  }

  for (const w of wins) {
    const qty = w.qty || 1;

    // 코인 먼저 판정 (코인이면 업보로는 안 침)
    if (coinWords.length && includesAny(w.item_name, coinWords)) {
      const v = ensure(w);
      v.coin += qty;
      totalCoin += qty;
      continue;
    }

    const isUpbo = upboWords.length
      ? includesAny(w.item_name, upboWords)
      : w.prob == null || Number(w.prob) <= THRESHOLD; // 단어 없으면 옛 방식
    if (!isUpbo) continue;

    const v = ensure(w);
    v.total += qty;
    totalQty += qty;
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
      items.push({ ...it, done, remain: it.qty - done, memo: memoMap.get(`${v.id}|${it.name}`) || '' });
    }
    items.sort((a, b) => (a.prob ?? 99) - (b.prob ?? 99));
    viewerList.push({ ...v, items });
  }
  // 업보 많은 순 → 코인만 있는 사람은 뒤로
  viewerList.sort((a, b) => b.total - a.total || b.coin - a.coin);

  return {
    viewers: viewerList,
    total: { quantity: totalQty, delivered: totalDone, remaining: totalQty - totalDone, coin: totalCoin },
    viewerCount: viewerList.length,
  };
}

// 팬 화면 검색: 닉네임 또는 아이디에 검색어가 들어간 시청자만 반환.
export async function searchViewers(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const { viewers } = await getAdminView();
  return viewers.filter(
    (v) => v.id.toLowerCase().includes(q) || (v.nick || '').toLowerCase().includes(q),
  );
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

// 사이트 설정 (배너/좌우배너/공지/업보단어/코인단어). 테이블 없으면 빈 값.
export async function getSettings() {
  const empty = {
    banner_url: '', station_url: '', tagline: '', gallery: [],
    left_banner_url: '', left_banner_link: '',
    right_banner_url: '', right_banner_link: '',
    weflab_alert_url: '', weflab_roulette_url: '',
    notice: '', upbo_keywords: '', coin_keyword: '',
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
      notice: data.notice || '',
      upbo_keywords: data.upbo_keywords || '',
      coin_keyword: data.coin_keyword || '',
    };
  } catch {
    return empty;
  }
}
