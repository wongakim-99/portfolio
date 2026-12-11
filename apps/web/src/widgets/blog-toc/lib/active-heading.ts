// 목차에서 '지금 읽는 제목' 고르기. 화면을 읽는 쪽(model/use-active-heading.ts)과 나눠서 계산만 따로 시험함

/** 화면 위에서 이만큼 아래 선을 지난 제목을 읽는 중으로 봄. 목차로 옮겨 온 제목(html scroll-padding-top 24px)이 바로 켜지는 높이 */
export const READING_LINE = 120;

/**
 * tops 는 제목마다 화면 위에서 떨어진 거리(px). 기준선을 지난 마지막 제목의 순서를 돌려줌
 * 첫 제목 전이면 -1. 맨 아래까지 내렸으면 기준선에 못 닿는 마지막 제목들도 끝까지 읽은 것으로 보고 마지막 제목
 */
export function activeHeadingIndex(tops: readonly number[], line = READING_LINE, atBottom = false) {
  if (!tops.length) return -1;
  if (atBottom) return tops.length - 1;
  let active = -1;
  tops.forEach((top, index) => {
    if (top <= line) active = index;
  });
  return active;
}
