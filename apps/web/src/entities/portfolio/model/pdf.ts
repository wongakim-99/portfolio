// 포트폴리오 PDF 주소. app/gawon-portfolio.pdf/route.ts 가 요청 때 지금 보이는 내용(관리실에서 고친 내용이나 기본판)으로 그려 보냄
export const PORTFOLIO_PDF = {
  href: '/gawon-portfolio.pdf',
  filename: '김가원_Software_Engineer_포트폴리오.pdf',
} as const;

/**
 * 페이지에 거는 PDF 주소. 관리실에서 고친 시각을 ?v= 로 붙여 고칠 때마다 주소가 바뀌게 함
 * Cloudflare 가 .pdf 응답의 max-age=0 을 4시간(브라우저 캐시 TTL)으로 늘려서, 같은 주소면 고친 뒤에도 브라우저가 옛 PDF 를 보여 줄 수 있음 (2026-12-17 운영 머리글로 확인)
 */
export const pdfHref = (updatedAt: string | null) => (updatedAt ? `${PORTFOLIO_PDF.href}?v=${Date.parse(updatedAt).toString(36)}` : PORTFOLIO_PDF.href);
