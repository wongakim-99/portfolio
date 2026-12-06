import { describe, expect, it } from 'vitest';
import { countryName, placeName, regionName } from './place';

describe('위치 이름', () => {
  it('국내는 시도, 해외는 나라 이름으로 줄여 씀', () => {
    expect(placeName({ country: 'KR', region: 'KR-11' })).toBe('서울');
    expect(placeName({ country: 'KR', region: '' })).toBe('대한민국');
    expect(placeName({ country: 'US', region: '' })).toBe('미국');
    expect(placeName({ country: 'ZZ', region: '' })).toBe('모름');
  });

  it('모르는 코드는 그대로 보여 줌', () => {
    expect(regionName('KR-ZZ')).toBe('시도 모름');
    expect(regionName('KR-99')).toBe('KR-99');
    expect(countryName('Q1')).toBe('Q1');
  });
});
