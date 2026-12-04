// 본문의 노션 색 꼬리표(<span color="red">..</span>)를 색을 입힌 span 으로 바꿈
// rehype 플러그인. 글 안 HTML 은 그리지 않는데(react-markdown 기본) 노션 색 이름에 짝이 맞는 꼬리표만 살리고, 나머지는 지금처럼 글자로 둠
import { colorClass, colorTag } from './note-colors';

interface HtmlNode {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HtmlNode[];
}

const SPAN_OPEN = /^<span\b[^>]*>$/i;
const SPAN_CLOSE = /^<\/span\s*>$/i;
const rawOf = (node: HtmlNode) => (node.type === 'raw' ? (node.value ?? '').trim() : '');

// 같은 줄(형제) 안에서 start 의 여는 꼬리표와 짝이 되는 닫는 꼬리표 자리. 겹친 span 도 셈
function closingIndex(children: HtmlNode[], start: number): number {
  let depth = 0;
  for (let i = start; i < children.length; i += 1) {
    const raw = rawOf(children[i]!);
    if (SPAN_OPEN.test(raw)) depth += 1;
    else if (SPAN_CLOSE.test(raw) && (depth -= 1) === 0) return i;
  }
  return -1;
}

function paint(children: HtmlNode[]): HtmlNode[] {
  const out: HtmlNode[] = [];
  for (let i = 0; i < children.length; i += 1) {
    const node = children[i]!;
    const tag = colorTag(rawOf(node));
    const end = tag ? closingIndex(children, i) : -1;
    if (tag && end > i) {
      out.push({ type: 'element', tagName: 'span', properties: { className: [colorClass(tag)] }, children: paint(children.slice(i + 1, end)) });
      i = end;
      continue;
    }
    if (node.children) node.children = paint(node.children);
    out.push(node);
  }
  return out;
}

export function rehypeNoteColors() {
  return (tree: HtmlNode) => {
    if (tree.children) tree.children = paint(tree.children);
  };
}
