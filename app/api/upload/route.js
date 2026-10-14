import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

// 이미지 업로드 (관리자만). multipart/form-data 로 file 하나 받음.
// Supabase Storage 'assets' 버킷에 올리고 공개 URL 을 돌려줍니다.
export async function POST(req) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: '로그인이 필요해요.' }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ ok: false, error: '파일이 없어요.' }, { status: 400 });
  }

  const type = file.type || 'image/jpeg';
  if (!type.startsWith('image/')) {
    return NextResponse.json({ ok: false, error: '이미지 파일만 올릴 수 있어요.' }, { status: 400 });
  }
  if (file.size > 6 * 1024 * 1024) {
    return NextResponse.json({ ok: false, error: '이미지가 너무 커요 (6MB 이하).' }, { status: 400 });
  }

  const ext = (type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());

  const sb = supabaseAdmin();
  const { error } = await sb.storage.from('assets').upload(name, buf, {
    contentType: type,
    upsert: false,
  });
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const { data } = sb.storage.from('assets').getPublicUrl(name);
  return NextResponse.json({ ok: true, url: data.publicUrl });
}
