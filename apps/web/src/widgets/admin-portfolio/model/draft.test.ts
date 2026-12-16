import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT } from '@entities/portfolio';
import { countChars, fromDraft, move, toDraft } from './draft';

describe('포트폴리오 편집기 입력 상태', () => {
  it('기본판을 입력 칸으로 바꿨다가 되돌리면 그대로', () => {
    expect(fromDraft(toDraft(DEFAULT_CONTENT))).toEqual(JSON.parse(JSON.stringify(DEFAULT_CONTENT)));
  });

  it('빈 줄과 빈 칸은 빼고, 형광펜 표시는 조각으로 바꿈', () => {
    const draft = toDraft(DEFAULT_CONTENT);
    const first = draft.projects[0]!;
    draft.projects[0] = { ...first, award: '  ', points: '첫 줄\n\n  ==두 번째== 줄  \n', stack: 'Java, AWS (EB, ALB)', link: '' };
    const project = fromDraft(draft).projects[0]!;
    expect(project).not.toHaveProperty('award');
    expect(project).not.toHaveProperty('link');
    expect(project.points).toEqual(['첫 줄', [{ mark: '두 번째' }, ' 줄']]);
    expect(project.stack).toEqual(['Java', 'AWS (EB, ALB)']);
  });

  it('글자 수는 표시 기호를 빼고 셈', () => {
    const content = { ...DEFAULT_CONTENT, lead: '가나다' };
    const base = countChars({ ...content, lead: '' });
    expect(countChars(content)).toBe(base + 3);
  });

  it('순서 바꾸기는 끝을 넘지 않음', () => {
    expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(move(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
  });
});
