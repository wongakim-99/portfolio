// 크리스마스 시즌에 책상 맨 위 가장자리를 따라 늘어놓은 전구 줄의 모양 계산
// 줄은 일정한 간격으로 살짝 처지고, 처진 구간마다 전구 세 알이 매달림. 그리는 일은 ui/string-lights.tsx 가 함

export interface Bulb {
  x: number;
  y: number;
  /** 줄의 기울기를 따라 살짝 돌아간 각도(도) */
  angle: number;
  /** 0 부터 BULB_COLORS - 1. 색 순서대로 돌아가며 반짝임 */
  color: number;
}

export interface Garland {
  path: string;
  bulbs: Bulb[];
}

export const BULB_COLORS = 4;
/** 전구 줄이 차지하는 높이(px). 시즌에는 그만큼 페이지 위쪽을 비움 (christmas-sky.css) */
export const GARLAND_HEIGHT = 30;
/** 매단 곳에서 전구 알 끝까지(px) */
export const BULB_LENGTH = 15;

/** 처진 구간 하나의 대략적인 가로(px). 화면 넓이에 맞춰 늘이거나 줄여 양 끝을 맞춤 */
const SPAN = 120;
/** 줄을 거는 높이와 가운데가 처지는 깊이(px) */
const HANG_Y = 4;
const SAG = 7;
const BULBS_AT = [1 / 6, 1 / 2, 5 / 6];

/** 화면 넓이에 맞춘 전구 줄. 줄은 2차 곡선을 이어 붙이고, 전구는 곡선 위의 자리에 매닮 */
export function garland(width: number): Garland {
  const spans = Math.max(1, Math.round(width / SPAN));
  const span = width / spans;
  const round = (value: number) => Math.round(value * 10) / 10;
  let path = `M0 ${HANG_Y}`;
  const bulbs: Bulb[] = [];
  for (let i = 0; i < spans; i++) {
    const left = i * span;
    path += ` Q${round(left + span / 2)} ${HANG_Y + SAG * 2} ${round(left + span)} ${HANG_Y}`;
    for (const t of BULBS_AT) {
      // 조절점이 가운데라 x 는 t 에 비례하고, y 는 4 SAG t(1 - t) 만큼 처짐
      const slope = (4 * SAG * (1 - 2 * t)) / span;
      bulbs.push({
        x: round(left + span * t),
        y: round(HANG_Y + 4 * SAG * t * (1 - t)),
        angle: round((Math.atan(slope) * 180) / Math.PI / 2),
        color: bulbs.length % BULB_COLORS,
      });
    }
  }
  return { path, bulbs };
}
