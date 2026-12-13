import { describe, expect, it } from 'vitest';
import { BULB_COLORS, BULB_LENGTH, edgeStrands, garland, GARLAND_HEIGHT } from './lights';

describe('전구 줄', () => {
  it('화면 넓이만큼 양 끝까지 이어지고, 처진 구간마다 전구 세 알', () => {
    for (const width of [320, 390, 1440]) {
      const { path, bulbs } = garland(width);
      expect(path.endsWith(` ${width} 4`)).toBe(true);
      expect(bulbs.length % 3).toBe(0);
      expect(bulbs.every((bulb) => bulb.x > 0 && bulb.x < width)).toBe(true);
    }
    expect(garland(320).bulbs).toHaveLength(9);
    expect(garland(1440).bulbs).toHaveLength(36);
  });

  it('전구는 비워 둔 자리 안에 매달리고, 색은 차례로 돌아감', () => {
    const { bulbs } = garland(390);
    expect(Math.max(...bulbs.map((bulb) => bulb.y + BULB_LENGTH))).toBeLessThanOrEqual(GARLAND_HEIGHT);
    expect(bulbs.map((bulb) => bulb.color).slice(0, BULB_COLORS + 1)).toEqual([0, 1, 2, 3, 0]);
  });

  it('가운데 전구는 곧게, 양쪽 전구는 줄을 따라 반대로 기움', () => {
    const [left, middle, right] = garland(390).bulbs;
    expect(middle!.angle).toBe(0);
    expect(left!.angle).toBeGreaterThan(0);
    expect(right!.angle).toBeLessThan(0);
  });
});

describe('양옆 전구 줄', () => {
  it('두 모서리에서 하나씩 내려오고, 그 아래로는 양옆을 번갈아 둠', () => {
    const strands = edgeStrands(4000);
    expect(strands.slice(0, 2).map((strand) => [strand.side, strand.top])).toEqual([
      ['left', GARLAND_HEIGHT],
      ['right', GARLAND_HEIGHT],
    ]);
    const below = strands.slice(2).map((strand) => strand.side);
    expect(below.length).toBeGreaterThan(2);
    expect(below.every((side, index) => index === 0 || side !== below[index - 1])).toBe(true);
  });

  it('페이지 끝 가까이까지는 내려오지 않아 페이지를 늘이지 않음', () => {
    for (const height of [400, 1200, 4000]) {
      expect(edgeStrands(height).every((strand) => strand.top + strand.length <= height - 240)).toBe(true);
    }
    expect(edgeStrands(400)).toEqual([]);
  });
});
