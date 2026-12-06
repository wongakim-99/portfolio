// 방문자 지역. 서울 날짜, 나라, 시도마다 방문 수만 남김. IP 원문, IP 해시, 계정은 저장하지 않음
// 같은 날 같은 방문자는 한 번만 셈. 그 판단에 쓰는 해시는 그날의 임의 비밀값으로 만들어 메모리에만 둠

/** 남겨 두는 날 수. 관리실은 최근 30일까지만 보지만 넉넉히 둠 */
export const KEEP_REGION_DAYS = 90;
/** 하루에 기억하는 방문자 수 상한. 넘치면 그날 새 방문은 세지 않아 메모리가 늘지 않음 */
export const MAX_DAILY_VISITORS = 100_000;

export interface RegionVisits {
  /** 2026-12-06 (서울) */
  day: string;
  country: string;
  region: string;
  visits: number;
}

export abstract class VisitRegionRepository {
  /** 같은 날, 나라, 시도면 visits 를 더함 */
  abstract add(rows: readonly RegionVisits[]): Promise<void>;
  /** day 부터 오늘까지 */
  abstract since(day: string): Promise<RegionVisits[]>;
}
