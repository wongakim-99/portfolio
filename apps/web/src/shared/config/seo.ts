// 검색 결과와 링크 미리보기(카카오톡, 슬랙 등)에 같이 쓰는 값
// 페이지가 openGraph 를 새로 정하면 위 단계 값이 통째로 바뀌므로, 페이지마다 OPEN_GRAPH 를 펼쳐 넣음

/** public/og.png. 책상 위 종이 한 장 모양의 기본 미리보기 */
export const OG_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: '김가원 Software Engineer 포트폴리오' };

export const OPEN_GRAPH = { siteName: '김가원', locale: 'ko_KR', images: [OG_IMAGE] };
