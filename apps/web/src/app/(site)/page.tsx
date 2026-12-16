import type { Metadata } from 'next';
import { HomePage } from '@views/home';
import { loadPortfolio, pdfHref, personLd, portfolio } from '@entities/portfolio';
import { OPEN_GRAPH } from '@shared/config';
import { JsonLd } from '@shared/ui';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: {
    ...OPEN_GRAPH,
    type: 'website',
    url: '/',
    title: '김가원 | Software Engineer',
    description: 'AI 플랫폼의 화면부터 서버 연동까지 개발합니다.',
  },
};

// 사이트 이름과 주인. 검색 결과에 사이트 이름을 '김가원'으로 보이게 하고, 이름 검색을 이 사이트와 잇게 함
const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${portfolio.siteUrl}/#website`, name: '김가원', url: portfolio.siteUrl, inLanguage: 'ko-KR', publisher: { '@id': personLd['@id'] } },
    personLd,
  ],
};

// 첫 화면의 한 줄 소개는 포트폴리오와 같은 글이라 관리실에서 고친 내용을 따름
export default async function Page() {
  const { portfolio: content, updatedAt } = await loadPortfolio();
  return (
    <>
      <JsonLd data={SITE_LD} />
      <HomePage lead={content.lead} pdfHref={pdfHref(updatedAt)} />
    </>
  );
}
