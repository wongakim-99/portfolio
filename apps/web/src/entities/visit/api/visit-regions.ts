import { communityRequest } from '@shared/api';
import type { PlaceRange } from '@shared/lib';
import type { VisitRegions } from '../model/types';

/** 관리실 '접속 지역'의 방문자. 주인장(server:read)만 */
export const getVisitRegions = (range: PlaceRange) => communityRequest<VisitRegions>(`/admin/visit-regions?range=${range}`);
