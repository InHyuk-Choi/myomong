import { NextResponse } from 'next/server';
import { checkPassword, setSessionCookie } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(password)) {
    return NextResponse.json({ ok: false, error: '비밀번호가 틀렸어요.' }, { status: 401 });
  }
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}
