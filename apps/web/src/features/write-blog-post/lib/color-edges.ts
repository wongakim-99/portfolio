import type { JSONContent } from '@tiptap/core';

// 색 칠한 글과 굵게, 기울임, 취소선이 어긋나게 겹치면 ** 가 색 꼬리표(<span>) 바로 옆에 붙음
// 그 반대쪽에 조사 같은 글자가 붙으면 마크다운 규칙상 ** 가 열리거나 닫히지 못해 굵게가 풀림 (**굵<span>파랑</span>**이다)
// 색이 바뀌는 자리에 빈 글자 조각을 끼워, 마크다운으로 쓸 때 거기서 모양을 다 닫고 다시 열게 함 (**굵**<span>**파랑**</span>이다)

const COLOR_MARKS = new Set(['noteColor', 'noteBackground']);
// 링크는 [ ] 로 감싸서 꼬리표 옆에 붙어도 괜찮아서 뺌
const EMPHASIS_MARKS = new Set(['bold', 'italic', 'strike']);

const colorsOf = (node: JSONContent) =>
  (node.marks ?? [])
    .filter((mark) => COLOR_MARKS.has(mark.type))
    .map((mark) => `${mark.type}:${String(mark.attrs?.color)}`)
    .sort()
    .join(' ');

const sharesEmphasis = (a: JSONContent, b: JSONContent) =>
  (a.marks ?? []).some((mark) => EMPHASIS_MARKS.has(mark.type) && (b.marks ?? []).some((other) => other.type === mark.type));

/** 편집기 문서(JSON)를 마크다운으로 쓰기 전에 거침. 문서 자체는 바꾸지 않고 새 JSON 을 돌려줌 */
export function splitAtColorEdges(node: JSONContent): JSONContent {
  if (!node.content) return node;
  const content: JSONContent[] = [];
  node.content.forEach((child, i) => {
    const before = node.content![i - 1];
    if (before?.type === 'text' && child.type === 'text' && colorsOf(before) !== colorsOf(child) && sharesEmphasis(before, child)) {
      content.push({ type: 'text', text: '' });
    }
    content.push(splitAtColorEdges(child));
  });
  return { ...node, content };
}
