// 날짜는 서울 기준으로 나눔. 서버(컨테이너)는 UTC 라 9시간을 더해 계산함

const KST_OFFSET_MS = 9 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** 2026-12-06 */
export const seoulDay = (time: number) => new Date(time + KST_OFFSET_MS).toISOString().slice(0, 10);

/** 그 날 서울 0시 */
export const seoulDayStart = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - KST_OFFSET_MS);

/** 오늘까지 count 일. 오래된 날부터 */
export const recentSeoulDays = (now: number, count: number) => Array.from({ length: count }, (_, i) => seoulDay(now - (count - 1 - i) * DAY_MS));
