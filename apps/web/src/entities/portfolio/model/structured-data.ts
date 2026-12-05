import { portfolio } from './content';

// 검색 엔진이 '이 사이트는 누구의 것인지' 알아보게 하는 schema.org Person. 홈, 포트폴리오, 블로그 글쓴이에 같이 씀
export const personLd = {
  '@type': 'Person',
  '@id': `${portfolio.siteUrl}/#person`,
  name: portfolio.name,
  alternateName: 'Gawon Kim',
  jobTitle: 'Software Engineer',
  url: portfolio.siteUrl,
  sameAs: [portfolio.github],
} as const;
