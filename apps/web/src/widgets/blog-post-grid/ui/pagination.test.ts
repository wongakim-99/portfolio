import { describe, expect, it } from 'vitest';
import { pageItems } from './pagination';

describe('글 목록 쪽 번호', () => {
  it('일곱 쪽까지는 모두 보여 줌', () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('많으면 처음, 끝, 지금 쪽 앞뒤만 두고 사이를 줄임', () => {
    expect(pageItems(1, 20)).toEqual([1, 2, 'gap', 20]);
    expect(pageItems(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
    expect(pageItems(19, 20)).toEqual([1, 'gap', 18, 19, 20]);
    expect(pageItems(3, 20)).toEqual([1, 2, 3, 4, 'gap', 20]);
  });
});
