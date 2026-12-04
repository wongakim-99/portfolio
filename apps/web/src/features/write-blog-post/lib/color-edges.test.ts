import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { splitAtColorEdges } from './color-edges';

const bold = { type: 'bold' };
const link = { type: 'link', attrs: { href: 'https://example.com' } };
const red = { type: 'noteColor', attrs: { color: 'red' } };
const text = (value: string, ...marks: JSONContent['marks'] & object): JSONContent => ({ type: 'text', text: value, ...(marks.length ? { marks } : {}) });
const doc = (...inline: JSONContent[]): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph', content: inline }] });
const inline = (json: JSONContent) => json.content![0]!.content!;

describe('색 경계에서 굵게 끊기', () => {
  it('굵게 안에서 색이 바뀌는 자리에 빈 조각을 끼움', () => {
    const json = doc(text('가'), text('굵', bold), text('파랑', bold, red), text('이다'));
    expect(inline(splitAtColorEdges(json))).toEqual([text('가'), text('굵', bold), text(''), text('파랑', bold, red), text('이다')]);
  });

  it('색이 끝나고 굵게만 이어질 때도 끼움', () => {
    const json = doc(text('빨굵', red, bold), text('굵', bold));
    expect(inline(splitAtColorEdges(json))).toEqual([text('빨굵', red, bold), text(''), text('굵', bold)]);
  });

  it('굵게가 겹치지 않거나 링크만 겹치면 그대로 둠', () => {
    const plain = doc(text('가'), text('파랑', red), text('굵', bold));
    expect(splitAtColorEdges(plain)).toEqual(plain);
    const linked = doc(text('링크', link), text('파랑', link, red));
    expect(splitAtColorEdges(linked)).toEqual(linked);
  });

  it('목록 같은 안쪽 문단도 보고, 받은 문서는 바꾸지 않음', () => {
    const json: JSONContent = { type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: doc(text('굵', bold), text('파랑', bold, red)).content }] }] };
    const before = JSON.stringify(json);
    const out = splitAtColorEdges(json);
    expect(out.content![0]!.content![0]!.content![0]!.content).toHaveLength(3);
    expect(JSON.stringify(json)).toBe(before);
  });
});
