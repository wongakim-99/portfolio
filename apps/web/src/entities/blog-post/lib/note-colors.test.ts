import { describe, expect, it } from 'vitest';
import { colorClass, colorTag, leadingColorSpan, openColorTag } from './note-colors';
import { rehypeNoteColors } from './rehype-note-colors';

type Node = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] };
const raw = (value: string): Node => ({ type: 'raw', value });
const text = (value: string): Node => ({ type: 'text', value });
const paragraph = (...children: Node[]) => ({ type: 'root', children: [{ type: 'element', tagName: 'p', children }] as Node[] });

describe('노션 색 꼬리표', () => {
  it('노션 색 이름의 글자 색과 배경 색만 알아봄', () => {
    expect(colorTag('<span color="red">')).toEqual({ color: 'red', background: false });
    expect(colorTag('<span color="blue_bg" discussion-urls="x">')).toEqual({ color: 'blue', background: true });
    expect(colorTag('<span color="teal">')).toBeNull();
    expect(colorTag('<span style="color:red">')).toBeNull();
    expect(openColorTag({ color: 'yellow', background: true })).toBe('<span color="yellow_bg">');
    expect(colorClass({ color: 'yellow', background: true })).toBe('md-bg-yellow');
  });

  it('맨 앞의 색 꼬리표를 안에 겹친 꼬리표까지 짝 맞춰 떼어 냄', () => {
    const src = '<span color="red"><span color="yellow_bg">**둘 다**</span> 빨강</span> 그 뒤';
    expect(leadingColorSpan(src)).toEqual({
      raw: '<span color="red"><span color="yellow_bg">**둘 다**</span> 빨강</span>',
      inner: '<span color="yellow_bg">**둘 다**</span> 빨강',
      tag: { color: 'red', background: false },
    });
    expect(leadingColorSpan('<span color="red">닫지 않음')).toBeNull();
    expect(leadingColorSpan('앞 글 <span color="red">빨강</span>')).toBeNull();
  });
});

describe('읽는 화면의 색 칠하기', () => {
  it('짝이 맞는 꼬리표 사이를 색 span 으로 감싸고 겹친 색도 칠함', () => {
    const tree = paragraph(text('이건 '), raw('<span color="red">'), raw('<span color="yellow_bg">'), text('중요'), raw('</span>'), raw('</span>'), text('해요'));
    rehypeNoteColors()(tree);
    expect(tree.children[0]!.children).toEqual([
      text('이건 '),
      {
        type: 'element',
        tagName: 'span',
        properties: { className: ['md-color-red'] },
        children: [{ type: 'element', tagName: 'span', properties: { className: ['md-bg-yellow'] }, children: [text('중요')] }],
      },
      text('해요'),
    ]);
  });

  it('굵게 같은 다른 모양 안팎의 색도 칠함', () => {
    const strong = { type: 'element', tagName: 'strong', children: [raw('<span color="blue">'), text('파랑'), raw('</span>')] };
    const tree = paragraph(strong);
    rehypeNoteColors()(tree);
    expect(strong.children).toEqual([{ type: 'element', tagName: 'span', properties: { className: ['md-color-blue'] }, children: [text('파랑')] }]);
  });

  it('모르는 색과 짝이 없는 꼬리표, 다른 HTML 은 그대로 둠 (react-markdown 이 글자로 보여 줌)', () => {
    const children = [raw('<span color="teal">'), text('청록'), raw('</span>'), raw('<span color="red">'), text('닫지 않음'), raw('<script>alert(1)</script>')];
    const tree = paragraph(...children.map((child) => ({ ...child })));
    rehypeNoteColors()(tree);
    expect(tree.children[0]!.children).toEqual(children);
  });
});
