import type { Metadata } from 'next';
import { BlogPage } from '@views/blog';
import { OPEN_GRAPH } from '@shared/config';

// 거르기(?tag=, ?page=)로 바뀐 목록도 대표 주소는 /blog 하나로 둠. RSS 는 구독기와 네이버 서치어드바이저가 읽음
export const metadata: Metadata = {
  alternates: { canonical: '/blog', types: { 'application/rss+xml': [{ url: '/blog/rss.xml', title: '김가원 블로그' }] } },
  openGraph: {
    ...OPEN_GRAPH,
    type: 'website',
    url: '/blog',
    title: '블로그 | 김가원',
    description: '김가원의 블로그. 기술 글은 누구나 읽고, 잠긴 글은 주인장에게 허락받거나 밀레니엄 문제를 풀면 읽을 수 있습니다.',
  },
};

export default function Page() {
  return <BlogPage />;
}
