// 사진 보기 창의 확대와 이동 계산. 화면 요소를 모르는 순수 함수라 따로 시험함
// 좌표는 모두 사진 자리(확대 전 사진이 놓이는 칸) 한가운데를 0 으로 둔 화면 픽셀

export interface View {
  /** 1 이면 화면에 맞춘 크기 */
  scale: number;
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export const FIT: View = { scale: 1, x: 0, y: 0 };
export const MAX_SCALE = 5;

export const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(1, scale));

/** point 아래에 있던 사진의 점이 배율을 바꾼 뒤에도 그 자리에 남도록 같이 옮김 */
export function zoomAt(view: View, scale: number, point: Point): View {
  const next = clampScale(scale);
  const ratio = next / view.scale;
  return { scale: next, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio };
}

/**
 * 사진이 화면보다 작은 쪽은 가운데로 되돌리고, 큰 쪽은 가장자리가 화면 안으로 들어오지 않을 만큼만 밀게 함
 * base 는 확대 전 사진 크기, screen 은 창 크기, center 는 창 안에서 사진 자리 한가운데
 */
export function clampView(view: View, base: Size, screen: Size, center: Point): View {
  const axis = (offset: number, length: number, room: number, middle: number) => {
    const half = (length * view.scale) / 2;
    if (half * 2 <= room) return 0;
    return Math.min(half - middle, Math.max(room - half - middle, offset));
  };
  return {
    scale: view.scale,
    x: axis(view.x, base.width, screen.width, center.x),
    y: axis(view.y, base.height, screen.height, center.y),
  };
}
