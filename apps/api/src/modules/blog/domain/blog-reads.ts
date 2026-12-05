// 글별 조회수. 글을 열고 머문 사람(열어 봄)과 글 끝까지 내려간 사람(끝까지 읽음)을 글마다 방문자 하나당 한 번 셈
// 머문 시간은 서버가 잼: 글을 줄 때 읽음 표를 같이 주고, 표를 받은 지 정한 시간이 지나야 받아 줌

export const READ_STAGES = ['open', 'finish'] as const;
export type ReadStage = (typeof READ_STAGES)[number];

/** 열어 봄으로 세기까지 머물러야 하는 시간 */
export const OPEN_AFTER_MS = 5_000;

/** 끝까지 읽음은 읽는 시간의 1/4 이상 머물러야 셈. 짧은 글도 10초, 긴 글도 2분이면 됨 */
export const finishAfterMs = (readMinutes: number) => Math.min(120_000, Math.max(10_000, Math.round(readMinutes * 60_000 * 0.25)));

/** 표는 받은 뒤 12시간까지 씀. 탭을 열어 두었다가 나중에 마저 읽는 사람까지 */
export const TICKET_MAX_AGE_MS = 12 * 60 * 60_000;

export const stageWait = (stage: ReadStage, readMinutes: number) => (stage === 'open' ? OPEN_AFTER_MS : finishAfterMs(readMinutes));

/** 표를 받은 지 기다릴 만큼 지났고 너무 오래되지 않았으면 받아 줌 */
export const ticketRipe = (issuedAt: number, now: number, wait: number) => now - issuedAt >= wait && now - issuedAt <= TICKET_MAX_AGE_MS;

export interface ReadCounts {
  opened: number;
  finished: number;
}

export interface ReadDay extends ReadCounts {
  /** 서울 날짜 (2026-12-05) */
  day: string;
}

/** 관리실 날짜별 그래프에 싣는 날 수 */
export const READ_DAYS = 30;

/** since 부터 오늘(서울)까지 날마다 한 칸씩. 기록이 없는 날은 0 */
export function fillDays(days: string[], found: Map<string, ReadCounts>): ReadDay[] {
  return days.map((day) => ({ day, opened: found.get(day)?.opened ?? 0, finished: found.get(day)?.finished ?? 0 }));
}
