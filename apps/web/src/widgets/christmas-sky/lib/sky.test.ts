import { describe, expect, it } from 'vitest';
import { flakeCount, makeFlake, newFlight, sleighAt, stepFlake } from './sky';

// 늘 같은 순서로 나오는 난수. 테스트마다 결과가 같게 함
const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('크리스마스 하늘', () => {
  it('눈송이 수는 휴대폰에서 적고 큰 화면에서도 160 송이까지', () => {
    expect(flakeCount(390, 844)).toBe(37);
    expect(flakeCount(320, 400)).toBe(24);
    expect(flakeCount(3840, 2160)).toBe(160);
  });

  it('바닥 밑으로 나간 눈송이는 위에서 다시 내림', () => {
    const random = seeded();
    const flake = makeFlake(800, 600, random);
    flake.y = 605;
    stepFlake(flake, 0.05, 1, 800, 600, random);
    expect(flake.y).toBeLessThan(0);
  });

  it('썰매는 오른쪽 밖에서 들어와 왼쪽 밖으로 나가고, 좁은 화면에서는 작게 지나감', () => {
    const flight = newFlight(0, 1280, 800, 262, seeded());
    expect(sleighAt(flight, 0, 1280).x).toBeGreaterThan(1280);
    const end = sleighAt(flight, flight.duration, 1280);
    expect(end.done).toBe(true);
    expect(end.x + 262 * flight.scale).toBeLessThan(0);
    expect(newFlight(0, 390, 844, 262, seeded()).scale).toBeLessThan(1);
  });
});
