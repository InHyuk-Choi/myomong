import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'admin_session';

// 비밀번호를 직접 쿠키에 담지 않고, 비밀번호+SECRET 을 해시한 값을 담습니다.
// 쿠키를 훔쳐봐도 원래 비밀번호는 알 수 없습니다.
function expectedToken() {
  const pw = process.env.ADMIN_PASSWORD || '';
  const secret = process.env.SESSION_SECRET || 'dev-secret';
  return crypto.createHmac('sha256', secret).update(pw).digest('hex');
}

// 비밀번호가 맞는지 검사
export function checkPassword(input) {
  const pw = process.env.ADMIN_PASSWORD || '';
  if (!pw) return false;
  // 길이가 달라도 타이밍 공격을 줄이기 위해 해시 비교
  const a = crypto.createHash('sha256').update(String(input)).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}

// 로그인 성공 시 쿠키 발급 (API 라우트에서 호출)
export async function setSessionCookie() {
  const jar = await cookies();
  jar.set(COOKIE, expectedToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30일
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

// 현재 요청이 관리자로 로그인돼 있는지
export async function isAdmin() {
  const jar = await cookies();
  const v = jar.get(COOKIE)?.value;
  if (!v) return false;
  const want = expectedToken();
  try {
    return crypto.timingSafeEqual(Buffer.from(v), Buffer.from(want));
  } catch {
    return false;
  }
}
