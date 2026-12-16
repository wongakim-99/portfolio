import type { Metadata } from 'next';
import { PortfolioPage } from '@views/portfolio';
import { loadPortfolio, pdfHref, personLd, portfolio } from '@entities/portfolio';
import { OPEN_GRAPH } from '@shared/config';
import { JsonLd } from '@shared/ui';

export const metadata: Metadata = {
  title: '포트폴리오',
  description: '김가원의 경력, 프로젝트, 기술과 이력을 정리한 포트폴리오',
  alternates: { canonical: '/portfolio' },
  openGraph: {
    ...OPEN_GRAPH,
    type: 'profile',
    url: '/portfolio',
    title: '포트폴리오 | 김가원',
    description: 'AI 플랫폼의 화면부터 서버 연동까지 개발합니다.',
  },
};

// 한 사람을 소개하는 페이지라는 표시 (schema.org ProfilePage)
const PROFILE_LD = { '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${portfolio.siteUrl}/portfolio`, mainEntity: personLd };

// 관리실에서 고친 내용을 요청 때마다 API 에서 받아 그림. API 가 꺼져 있으면 코드의 기본판
export default async function Page() {
  const { portfolio: content, updatedAt } = await loadPortfolio();
  return (
    <>
      <JsonLd data={PROFILE_LD} />
      <PortfolioPage portfolio={content} pdfHref={pdfHref(updatedAt)} />
    </>
  );
}
