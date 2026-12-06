// 지도 위 크기와 진하기. 색 단계는 tokens.css 의 --map-1 ~ --map-5

export const FILL_STEPS = 5;

/** 시도 색 단계. 0 이면 빈 땅, 가장 많은 곳에 견준 비율로 1~5 */
export function fillStep(count: number, largest: number): number {
  if (count <= 0 || largest <= 0) return 0;
  return Math.min(FILL_STEPS, Math.max(1, Math.ceil((count / largest) * FILL_STEPS)));
}

/** 핀 지름(px). 넓이가 수에 비례하도록 제곱근으로 키움 */
export function pinSize(count: number, largest: number, min = 22, max = 34): number {
  if (largest <= 0) return min;
  return Math.round(min + (max - min) * Math.sqrt(Math.min(1, count / largest)));
}

/** 핀에 얹는 짧은 수: 999, 1.2천, 3만 */
export const shortCount = (count: number) => new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 }).format(count);

/** 비율 12.5% (전체가 0 이면 0%) */
export const share = (count: number, total: number) => `${total ? Math.round((count / total) * 1000) / 10 : 0}%`;
