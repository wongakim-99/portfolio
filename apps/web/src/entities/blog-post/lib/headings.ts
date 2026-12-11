import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

// 글 목차. 본문 마크다운의 제목(#, ##, ###)마다 주소에 쓸 id 를 붙이고, 같은 규칙으로 목차 목록을 뽑음
// 본문을 그리는 BlogMarkdown(remarkHeadingIds)과 목차(blogHeadings)가 같은 함수로 id 를 정해서, 목차 링크가 늘 그 제목에 닿음

/** 목차 한 줄. depth 는 마크다운 # 개수 (1~3) */
export interface BlogHeading {
  id: string;
  text: string;
  depth: number;
}

interface MdNode {
  type: string;
  value?: string;
  depth?: number;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

// 목차에 넣는 깊이. #### 부터는 글 안의 작은 소제목이라 뺌
const MAX_DEPTH = 3;

// 굵게, 코드, 링크 안의 글자만 이어 붙임. 노션 색 <span> 같은 HTML 조각은 글자가 아니라 뺌
const textOf = (node: MdNode): string => {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? '';
  if (node.type === 'html') return '';
  return (node.children ?? []).map(textOf).join('');
};

/** '설치 방법 (Windows)' 를 'h-설치-방법-windows' 로. 앞에 h- 를 붙여 id 가 window.alert 같은 브라우저 전역 이름과 겹치지 않게 함 */
export function headingSlug(text: string) {
  const slug = text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `h-${slug || 'section'}`;
}

/** 제목마다 id 를 붙이고(hProperties.id, 그릴 때 태그의 id 가 됨) 목차 줄을 돌려줌. 같은 id 가 또 나오면 -2, -3 을 붙임 */
export function collectHeadings(tree: MdNode): BlogHeading[] {
  const headings: BlogHeading[] = [];
  const used = new Set<string>();
  const walk = (node: MdNode) => {
    if (node.type === 'heading' && node.depth && node.depth <= MAX_DEPTH) {
      const text = textOf(node).replace(/\s+/g, ' ').trim();
      // 사진만 있는 제목처럼 글자가 없으면 목차에 둘 이름이 없어서 건너뜀
      if (!text) return;
      const base = headingSlug(text);
      let id = base;
      for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
      used.add(id);
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      headings.push({ id, text, depth: node.depth });
      return;
    }
    node.children?.forEach(walk);
  };
  walk(tree);
  return headings;
}

/** BlogMarkdown 이 쓰는 remark 플러그인. 그리는 제목 태그에 목차와 같은 id 를 붙임 */
export function remarkHeadingIds() {
  return (tree: MdNode) => {
    collectHeadings(tree);
  };
}

// 본문을 그리지 않고 제목만 뽑을 때 쓰는 파서. BlogMarkdown 과 같은 GFM 규칙이라 코드 블록, 표 안의 # 도 똑같이 제목이 아님
const parser = unified().use(remarkParse).use(remarkGfm);

/** 본문 마크다운의 목차. 서버에서 미리 그릴 때도 같이 쓸 수 있게 브라우저 화면(DOM)을 읽지 않음 */
export const blogHeadings = (source: string): BlogHeading[] => collectHeadings(parser.parse(source) as unknown as MdNode);
