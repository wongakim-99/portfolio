import { koreaRegion, maskedNetwork, tallyPlaces, toPlace } from '../src/modules/geo/domain/ip-place.js';
import { recentSeoulDays, seoulDay, seoulDayStart } from '../src/shared/domain/seoul-day.js';

describe('IP 위치 도움 함수', () => {
  it('끝을 가린 주소를 그 대역의 첫 주소로 바꿈', () => {
    expect(maskedNetwork('203.0.113.*')).toBe('203.0.113.0');
    expect(maskedNetwork('2001:db8:85a3:*')).toBe('2001:db8:85a3::');
    expect(maskedNetwork('2001:db8::*')).toBe('2001:db8::');
    expect(maskedNetwork('알 수 없음')).toBeNull();
    expect(maskedNetwork('203.0.113.7')).toBeNull();
  });

  it('위치 DB 판마다 다른 영문 시도 이름을 같은 코드로 맞춤', () => {
    for (const name of ['Seoul', 'Seoul-teukbyeolsi']) expect(koreaRegion(name)).toBe('KR-11');
    for (const name of ['Gyeonggi-do', 'Gyeonggi']) expect(koreaRegion(name)).toBe('KR-41');
    for (const name of ['North Chungcheong', 'Chungcheongbuk-do']) expect(koreaRegion(name)).toBe('KR-43');
    expect(koreaRegion('Jeonbuk State')).toBe('KR-45');
    expect(koreaRegion('Atlantis')).toBe('');
  });

  it('해외는 나라까지만, 국내만 시도까지 남김', () => {
    expect(toPlace('KR', 'Busan')).toEqual({ country: 'KR', region: 'KR-26' });
    expect(toPlace('US', 'New Jersey')).toEqual({ country: 'US', region: '' });
    expect(toPlace(undefined, undefined)).toEqual({ country: 'ZZ', region: '' });
  });

  it('위치마다 센 수를 나라별, 시도별로 모음', () => {
    const tally = tallyPlaces([
      { place: { country: 'KR', region: 'KR-11' }, count: 3 },
      { place: { country: 'KR', region: '' }, count: 1 },
      { place: { country: 'US', region: '' }, count: 5 },
      { place: { country: 'ZZ', region: '' }, count: 2 },
      { place: { country: 'KR', region: 'KR-11' }, count: 1 },
    ]);
    expect(tally).toEqual({
      total: 12, korea: 5, abroad: 5, unknown: 2,
      countries: [{ code: 'KR', count: 5 }, { code: 'US', count: 5 }, { code: 'ZZ', count: 2 }],
      regions: [{ code: 'KR-11', count: 4 }, { code: 'KR-ZZ', count: 1 }],
    });
  });

  it('날짜는 서울 기준으로 나눔', () => {
    const at = Date.parse('2026-12-05T16:30:00Z');
    expect(seoulDay(at)).toBe('2026-12-06');
    expect(seoulDayStart('2026-12-06').toISOString()).toBe('2026-12-05T15:00:00.000Z');
    expect(recentSeoulDays(at, 3)).toEqual(['2026-12-04', '2026-12-05', '2026-12-06']);
  });
});
