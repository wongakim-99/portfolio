import type { Metadata } from 'next';
import { FeedPage } from '@views/feed';
import { OPEN_GRAPH } from '@shared/config';

export const metadata: Metadata = {
  alternates: { canonical: '/feed' },
  openGraph: {
    ...OPEN_GRAPH,
    type: 'website',
    url: '/feed',
    title: '피드 | 김가원',
    description: '김가원의 포트폴리오 피드. 긴 글을 읽고, 로그인해서 글과 댓글을 남기고 내 페이지를 꾸밀 수 있습니다.',
  },
};

export default function Page() {
  return <FeedPage />;
}
