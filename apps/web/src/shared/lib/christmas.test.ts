import { describe, expect, it } from 'vitest';
import { isChristmasDay } from './christmas';

describe('크리스마스 당일', () => {
  it('서울 기준 12월 25일 0시부터 24시까지만', () => {
    expect(isChristmasDay(new Date('2026-12-24T14:59:59Z'))).toBe(false);
    expect(isChristmasDay(new Date('2026-12-24T15:00:00Z'))).toBe(true);
    expect(isChristmasDay(new Date('2026-12-25T14:59:59Z'))).toBe(true);
    expect(isChristmasDay(new Date('2026-12-25T15:00:00Z'))).toBe(false);
  });
});
