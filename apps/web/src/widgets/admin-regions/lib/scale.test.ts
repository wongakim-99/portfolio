import { describe, expect, it } from 'vitest';
import { fillStep, pinSize, share, shortCount } from './scale';

describe('지도 크기와 진하기', () => {
  it('없으면 빈 땅, 있으면 가장 많은 곳에 견줘 1~5 단계', () => {
    expect(fillStep(0, 10)).toBe(0);
    expect(fillStep(1, 10)).toBe(1);
    expect(fillStep(5, 10)).toBe(3);
    expect(fillStep(10, 10)).toBe(5);
    expect(fillStep(3, 0)).toBe(0);
  });

  it('핀은 수의 제곱근으로 커지고 최소, 최대 크기를 넘지 않음', () => {
    expect(pinSize(1, 100)).toBe(23);
    expect(pinSize(25, 100)).toBe(28);
    expect(pinSize(100, 100)).toBe(34);
    expect(pinSize(500, 100)).toBe(34);
    expect(pinSize(0, 0)).toBe(22);
  });

  it('핀 숫자와 비율은 짧게', () => {
    expect(shortCount(999)).toBe('999');
    expect(shortCount(1234)).toBe('1.2천');
    expect(share(1, 8)).toBe('12.5%');
    expect(share(0, 0)).toBe('0%');
  });
});
