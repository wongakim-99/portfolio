import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { blogHeadings, headingSlug, remarkHeadingIds } from './headings';

describe('글 목차', () => {
  it('제목 글자를 주소에 쓸 id 로 바꿈. 한글은 살리고 기호와 이모지는 뺌', () => {
    expect(headingSlug('설치 방법 (Windows)')).toBe('h-설치-방법-windows');
    expect(headingSlug('🚀 시작하기!')).toBe('h-시작하기');
    expect(headingSlug('  Next.js  16 ')).toBe('h-nextjs-16');
    expect(headingSlug('???')).toBe('h-section');
  });

  it('#, ##, ### 만 목차에 넣고 코드 블록 안의 # 은 제목이 아님', () => {
    const source = ['# 하나', '## 둘', '### 셋', '#### 넷', '```sh', '# 주석', '```', '본문 # 아님'].join('\n');
    expect(blogHeadings(source)).toEqual([
      { id: 'h-하나', text: '하나', depth: 1 },
      { id: 'h-둘', text: '둘', depth: 2 },
      { id: 'h-셋', text: '셋', depth: 3 },
    ]);
  });

  it('굵게, 코드, 링크, 노션 색 같은 꾸밈은 빼고 글자만 남김', () => {
    const source = '## **굵게** 와 `useMemo` 그리고 [링크](https://example.com) <span color="red">빨강</span>';
    expect(blogHeadings(source)[0]).toMatchObject({ text: '굵게 와 useMemo 그리고 링크 빨강', id: 'h-굵게-와-usememo-그리고-링크-빨강' });
  });

  it('같은 제목이 또 나오면 뒤에 번호를 붙여 id 가 겹치지 않게 함', () => {
    const ids = blogHeadings(['## 정리', '## 정리', '## 정리 2', '## 정리'].join('\n')).map((heading) => heading.id);
    expect(ids).toEqual(['h-정리', 'h-정리-2', 'h-정리-2-2', 'h-정리-3']);
  });

  it('글자가 없는 제목은 목차에서 뺌', () => {
    expect(blogHeadings('## ![사진](/a.png)\n## 남는 제목')).toEqual([{ id: 'h-남는-제목', text: '남는 제목', depth: 2 }]);
  });

  it('본문을 그릴 때 붙이는 id 와 목차의 id 가 같음', () => {
    const source = ['# 들어가며', '> 💡 콜아웃', '## 표', '| a | b |', '| - | - |', '| 1 | 2 |', '## 들어가며'].join('\n');
    const processor = unified().use(remarkParse).use(remarkGfm).use(remarkHeadingIds);
    const tree = processor.runSync(processor.parse(source)) as unknown as { children: { type: string; data?: { hProperties?: { id?: string } } }[] };
    const rendered = tree.children.filter((node) => node.type === 'heading').map((node) => node.data?.hProperties?.id);
    expect(rendered).toEqual(blogHeadings(source).map((heading) => heading.id));
    expect(rendered).toEqual(['h-들어가며', 'h-표', 'h-들어가며-2']);
  });
});
