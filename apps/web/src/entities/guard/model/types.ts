import type { GeoStatus, Place, PlaceRange, PlaceTally } from '@shared/lib';

// GET /api/community/admin/guard 응답 (apps/api/src/modules/guard). 주소는 끝을 가린 것(203.0.113.*)만 옴
// place 는 그 주소 대역의 나라, 시도. 서버에 위치 DB 가 없으면 모름(ZZ)
export type GuardKind = 'scanner' | 'throttled' | 'login' | 'honeypot';

export const GUARD_LABEL: Record<GuardKind, string> = {
  scanner: '털기 주소',
  throttled: '횟수 초과',
  login: '로그인 실패',
  honeypot: '숨은 칸',
};

export interface GuardBan {
  id: string;
  ip: string;
  kind: GuardKind;
  reason: string;
  since: string;
  until: string;
  /** 막혀 있는 동안 돌려보낸 요청 수 */
  blocked: number;
  place: Place;
}

export interface GuardEvent {
  at: string;
  kind: GuardKind;
  ip: string;
  method: string;
  path: string;
  agent: string;
  place: Place;
}

export interface GuardOverview {
  keepDays: number;
  geo: GeoStatus;
  /** 최근 24시간 */
  counts: Record<GuardKind, number>;
  rules: { kind: GuardKind; count: number; hours: number }[];
  bans: GuardBan[];
  topIps: { ip: string; count: number; kinds: GuardKind[]; place: Place }[];
  events: GuardEvent[];
  /** 관리 패널(gawon-control) 'IP 차단' 목록. blocked 는 api 가 다시 뜬 뒤 돌려보낸 수 */
  panel: { ips: string[]; blocked: number };
}

/** GET /api/community/admin/guard/regions. 기간 안 털기 시도를 나라별, 시도별로 모은 것 */
export interface GuardRegions {
  range: PlaceRange;
  /** 서울 날짜 2026-12-06 */
  from: string;
  to: string;
  geo: GeoStatus;
  /** 기록 수. 한 주소가 1분에 남기는 줄 수에 상한이 있어 실제 요청보다 적을 수 있음 */
  events: PlaceTally;
  /** 끝을 가린 주소 수 */
  addresses: PlaceTally;
}
