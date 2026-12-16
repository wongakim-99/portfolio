import type { PortfolioContent } from './content';

// apps/api/src/modules/portfolio 의 응답 모양

/** GET /api/portfolio. content 가 null 이면 아직 고친 적 없어 코드의 기본판을 씀 */
export interface PortfolioResponse {
  content: PortfolioContent | null;
  updatedAt: string | null;
}

/** 관리실 편집기 (GET, PUT /api/portfolio/admin). 저장할 때 version 을 돌려보내 그새 다른 곳에서 고쳤는지 확인함 */
export interface PortfolioDraft extends PortfolioResponse {
  version: number;
}
