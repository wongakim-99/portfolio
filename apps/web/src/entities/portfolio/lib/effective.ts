import { portfolio, type Portfolio, type PortfolioContent } from '../model/content';

/** 코드에 둔 기본판에서 관리실이 고칠 수 있는 부분만 */
export const DEFAULT_CONTENT: PortfolioContent = {
  lead: portfolio.lead,
  about: portfolio.about,
  work: portfolio.work,
  projects: portfolio.projects,
  skills: portfolio.skills,
  history: portfolio.history,
};

/** 화면에 보일 포트폴리오. 관리실에서 고친 내용이 있으면 그것을, 없으면 기본판을 씀. 이름과 연락처는 늘 기본판 */
export function withContent(content: PortfolioContent | null | undefined): Portfolio {
  if (!content) return portfolio;
  const { lead, about, work, projects, skills, history } = content;
  return { ...portfolio, lead, about, work, projects, skills, history };
}
