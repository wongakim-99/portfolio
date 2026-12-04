import { describe, expect, it } from 'vitest';
import { clampScale, clampView, FIT, MAX_SCALE, zoomAt } from './zoom';

describe('사진 확대 계산', () => {
  it('배율은 화면에 맞춘 크기와 최대 배율 사이로 묶음', () => {
    expect(clampScale(0.3)).toBe(1);
    expect(clampScale(2.5)).toBe(2.5);
    expect(clampScale(40)).toBe(MAX_SCALE);
  });

  it('누른 점이 확대 뒤에도 같은 자리에 남음', () => {
    const view = zoomAt(FIT, 2, { x: 100, y: -40 });
    expect(view).toEqual({ scale: 2, x: -100, y: 40 });
    // 사진 위의 점 (100, -40) 이 2배가 되어도 화면의 (100, -40) 에 있음
    expect(100 * view.scale + view.x).toBe(100);
    expect(-40 * view.scale + view.y).toBe(-40);
  });

  it('한가운데를 기준으로 키우면 옮기지 않음', () => {
    expect(zoomAt({ scale: 2, x: 30, y: 0 }, 4, { x: 30, y: 0 })).toEqual({ scale: 4, x: 30, y: 0 });
  });

  it('화면보다 작은 쪽은 가운데로, 큰 쪽은 가장자리까지만 밀림', () => {
    const base = { width: 400, height: 300 };
    const screen = { width: 1000, height: 800 };
    const center = { x: 500, y: 400 };
    // 3배면 1200 x 900. 가로는 100, 세로는 50 까지 밀 수 있음
    expect(clampView({ scale: 3, x: 999, y: -999 }, base, screen, center)).toEqual({ scale: 3, x: 100, y: -50 });
    expect(clampView({ scale: 3, x: 40, y: 20 }, base, screen, center)).toEqual({ scale: 3, x: 40, y: 20 });
    // 2배면 800 x 600 으로 화면보다 작아서 가운데로 돌아옴
    expect(clampView({ scale: 2, x: 80, y: 60 }, base, screen, center)).toEqual({ scale: 2, x: 0, y: 0 });
  });

  it('사진 자리가 창 한가운데가 아니어도 가장자리를 맞춤', () => {
    // 사진 자리 한가운데가 위쪽 막대 때문에 창보다 아래(y 420)에 있음
    const view = clampView({ scale: 3, x: 0, y: 999 }, { width: 400, height: 300 }, { width: 1000, height: 800 }, { x: 500, y: 420 });
    // 위 가장자리가 창 위 끝(0)에 닿을 때까지: 420 + y - 450 = 0
    expect(view.y).toBe(30);
  });
});
