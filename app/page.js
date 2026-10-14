import { redirect } from 'next/navigation';

// 루트(/)로 들어오면 스트리머 공개 페이지로 보냅니다.
export default function Home() {
  const slug = process.env.NEXT_PUBLIC_STREAMER_SLUG || 'heartz';
  redirect(`/${slug}`);
}
