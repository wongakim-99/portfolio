// 노션에서 고르던 글자 색과 배경 색. 본문에는 노션 마크다운과 같은 <span color="red">글</span>, <span color="red_bg">글</span> 꼴로 저장함
// 같은 꼴이라 노션에서 옮겨 온 글도 색이 남고, 색을 모르는 곳에서 열어도 글자는 그대로 읽힘

export const NOTE_COLORS = ['gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

export const NOTE_COLOR_LABEL: Record<NoteColor, string> = {
  gray: '회색',
  brown: '갈색',
  orange: '주황색',
  yellow: '노란색',
  green: '초록색',
  blue: '파란색',
  purple: '보라색',
  pink: '분홍색',
  red: '빨간색',
};

export interface NoteColorTag {
  color: NoteColor;
  /** true 면 배경 색(red_bg), 아니면 글자 색(red) */
  background: boolean;
}

const OPEN_TAG = new RegExp(`^<span\\s+color="(${NOTE_COLORS.join('|')})(_bg)?"[^>]*>$`);
const SPAN_TAG = /<(\/?)span\b[^>]*>/gi;

/** '<span color="red_bg">' 같은 여는 꼬리표의 색. 노션 색 이름이 아니면 null */
export function colorTag(tag: string): NoteColorTag | null {
  const match = OPEN_TAG.exec(tag.trim());
  return match ? { color: match[1] as NoteColor, background: Boolean(match[2]) } : null;
}

export const openColorTag = ({ color, background }: NoteColorTag) => `<span color="${color}${background ? '_bg' : ''}">`;

/** 쓰기 칸과 읽는 화면이 같이 쓰는 칠하기 class */
export const colorClass = ({ color, background }: NoteColorTag) => `md-${background ? 'bg' : 'color'}-${color}`;

/** 글 맨 앞의 색 꼬리표 한 덩어리. 안에 든 꼬리표까지 짝을 맞춰 닫는 꼬리표를 찾음 */
export function leadingColorSpan(src: string): { raw: string; inner: string; tag: NoteColorTag } | null {
  const open = /^<span\b[^>]*>/i.exec(src);
  const tag = open && colorTag(open[0]);
  if (!open || !tag) return null;
  const tags = new RegExp(SPAN_TAG.source, 'gi');
  tags.lastIndex = open[0].length;
  let depth = 1;
  for (let match = tags.exec(src); match; match = tags.exec(src)) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) return { raw: src.slice(0, match.index + match[0].length), inner: src.slice(open[0].length, match.index), tag };
  }
  return null;
}
