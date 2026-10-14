import { createClient } from '@supabase/supabase-js';

// 서버 전용 Supabase 클라이언트.
// Service Role 키는 절대 브라우저로 나가면 안 되므로, 이 파일은
// 서버 컴포넌트와 API 라우트에서만 import 합니다.
let _client = null;

export function supabaseAdmin() {
  if (_client) return _client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경변수가 없습니다. .env.local 을 확인하세요.'
    );
  }

  _client = createClient(url, key, {
    auth: { persistSession: false },
  });
  return _client;
}
