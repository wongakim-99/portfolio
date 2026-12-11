// 블로그 글 링크 미리보기 그림(ui/share-card.tsx)의 글자 다듬기. 그림은 글자가 넘쳐도 줄어들지 않아서 미리 길이를 맞춤

/** 미리보기 그림 크기. 카카오톡, 링크드인, X 가 모두 잘 보여 주는 1.91:1 */
export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const;

// 가장 작은 제목 글자(48px)로 종이 안에 세 줄까지 들어가는 한글 글자 수. 한 줄에 스무 자 남짓 (2026-12-11 그려 보고 정함)
const TITLE_MAX = 60;
// 태그 줄 한 줄에 들어가는 글자 수 (# 과 사이 띄움 포함)
const TAGS_MAX = 34;

/** 제목이 길수록 글자를 줄여 종이 안에 세 줄까지 들어가게 함 */
export function shareTitleSize(title: string) {
  const length = [...title].length;
  if (length <= 14) return 80;
  if (length <= 26) return 66;
  if (length <= 40) return 56;
  return 48;
}

/** 그래도 넘치는 긴 제목은 자르고 말줄임표를 붙임 */
export function shareTitle(title: string) {
  const chars = [...title.replace(/\s+/g, ' ').trim()];
  return chars.length > TITLE_MAX ? `${chars.slice(0, TITLE_MAX - 1).join('').trimEnd()}…` : chars.join('');
}

/** 한 줄에 들어갈 만큼만 앞에서부터 (최대 4개) */
export function shareTags(tags: string[]) {
  const picked: string[] = [];
  let used = 0;
  for (const tag of tags.slice(0, 4)) {
    const width = [...tag].length + 2;
    if (used + width > TAGS_MAX) break;
    picked.push(tag);
    used += width;
  }
  return picked;
}
