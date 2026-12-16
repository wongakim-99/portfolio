import { getJson, portfolioRequest } from '@shared/api';
import { withContent } from '../lib/effective';
import type { Portfolio, PortfolioContent } from '../model/content';
import type { PortfolioDraft, PortfolioResponse } from '../model/types';

/** 브라우저(숨은 터미널)에서 지금 보이는 포트폴리오. 못 받으면 코드의 기본판 */
export async function fetchPortfolio(): Promise<Portfolio> {
  try {
    return withContent((await getJson<PortfolioResponse>('/portfolio')).content);
  } catch {
    return withContent(null);
  }
}

/* 관리실 '포트폴리오' 칸 (portfolio:write) */

export const getPortfolioDraft = () => portfolioRequest<PortfolioDraft>('/admin');

export const savePortfolio = (content: PortfolioContent, version: number) =>
  portfolioRequest<PortfolioDraft>('/admin', { method: 'PUT', body: { content, version } });

/** 고친 내용을 지워 코드의 기본판으로 돌림 */
export const resetPortfolio = () => portfolioRequest<null>('/admin', { method: 'DELETE' });
