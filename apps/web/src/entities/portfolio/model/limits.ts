// 관리실 포트폴리오 편집기의 글자 수와 개수 한도. API(apps/api/src/modules/portfolio/domain/portfolio.ts)의 PORTFOLIO_LIMITS 와 같은 값
// 넘으면 API 가 칸 이름과 함께 알려 주고, 화면은 입력 칸의 maxLength 와 전체 글자 수로 미리 보여 줌
export const PORTFOLIO_LIMITS = {
  lead: 120,
  about: { max: 6, label: 20, text: 600 },
  work: 6,
  projects: 12,
  entry: { title: 80, period: 40, award: 60, role: 100, desc: 400, points: 16, point: 400, parts: 12, stack: 30, tech: 40, link: 300 },
  skills: { max: 10, label: 30, items: 30, item: 40 },
  history: { max: 20, when: 30, what: 120, note: 80 },
  totalChars: 20_000,
} as const;
