import { communityRequest } from '@shared/api';
import type { PlaceRange } from '@shared/lib';
import type { GuardOverview, GuardRegions } from '../model/types';

export const getGuardOverview = () => communityRequest<GuardOverview>('/admin/guard');
export const liftGuardBan = (id: string) => communityRequest(`/admin/guard/bans/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const getGuardRegions = (range: PlaceRange) => communityRequest<GuardRegions>(`/admin/guard/regions?range=${range}`);
