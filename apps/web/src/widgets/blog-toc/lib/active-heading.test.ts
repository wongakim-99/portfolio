import { describe, expect, it } from 'vitest';
import { activeHeadingIndex } from './active-heading';

describe('목차의 지금 읽는 제목', () => {
  it('기준선을 지난 마지막 제목을 고름', () => {
    expect(activeHeadingIndex([-500, -40, 300, 900], 120)).toBe(1);
    expect(activeHeadingIndex([-500, 100, 300], 120)).toBe(1);
  });

  it('첫 제목에 닿기 전이면 아무것도 안 고름', () => {
    expect(activeHeadingIndex([400, 900], 120)).toBe(-1);
    expect(activeHeadingIndex([], 120)).toBe(-1);
  });

  it('맨 아래까지 내렸으면 기준선에 못 닿은 마지막 제목을 고름', () => {
    expect(activeHeadingIndex([-200, 500, 700], 120, true)).toBe(2);
  });

  it('화면에 없는 제목(Infinity)은 건너뜀', () => {
    expect(activeHeadingIndex([-100, Number.POSITIVE_INFINITY, 50], 120)).toBe(2);
  });
});
