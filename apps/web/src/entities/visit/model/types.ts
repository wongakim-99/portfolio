import type { GeoStatus, PlaceRange, PlaceTally } from '@shared/lib';

/** GET /api/community/admin/visit-regions (apps/api/src/modules/visits). 하루 한 번씩 센 방문을 나라별, 시도별로 모은 것 */
export interface VisitRegions {
  range: PlaceRange;
  /** 서울 날짜 2026-12-06 */
  from: string;
  to: string;
  geo: GeoStatus;
  visits: PlaceTally;
}
