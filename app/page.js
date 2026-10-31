import { redirect } from 'next/navigation';
import { SITE_SLUG } from '@/lib/config';

// 루트(/)로 들어오면 스트리머 공개 페이지로 보냅니다.
export default function Home() {
  redirect(`/${SITE_SLUG}`);
}
