import { serverGet } from '@shared/api';
import { withContent } from '../lib/effective';
import type { Portfolio } from '../model/content';
import type { PortfolioResponse } from '../model/types';

/** 페이지 서버(홈, 포트폴리오, PDF)가 그릴 때. API 가 꺼져 있거나 고친 것이 없으면 코드의 기본판이라 페이지가 비지 않음 */
export async function loadPortfolio(): Promise<{ portfolio: Portfolio; updatedAt: string | null }> {
  const result = await serverGet<PortfolioResponse>('/portfolio');
  const data = result.ok ? result.data : null;
  return { portfolio: withContent(data?.content), updatedAt: data?.updatedAt ?? null };
}
