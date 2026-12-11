import { describe, expect, it } from 'vitest';
import { shareTags, shareTitle, shareTitleSize } from './share-card';

describe('블로그 글 미리보기 그림의 글자', () => {
  it('제목이 길수록 글자를 줄임', () => {
    expect(shareTitleSize('짧은 제목')).toBe(80);
    expect(shareTitleSize('홈서버 노트북으로 포트폴리오 배포하기')).toBe(66);
    expect(shareTitleSize('a'.repeat(60))).toBe(48);
  });

  it('너무 긴 제목은 잘라서 말줄임표를 붙이고, 짧은 제목은 띄어쓰기만 정리함', () => {
    expect(shareTitle('  줄바꿈이\n섞인   제목 ')).toBe('줄바꿈이 섞인 제목');
    const long = shareTitle('가'.repeat(80));
    expect([...long]).toHaveLength(60);
    expect(long.endsWith('…')).toBe(true);
  });

  it('태그는 한 줄에 들어갈 만큼, 네 개까지만', () => {
    expect(shareTags(['nestjs', 'docker', '홈서버', 'ci', '하나 더'])).toEqual(['nestjs', 'docker', '홈서버', 'ci']);
    expect(shareTags(['아주아주아주아주아주아주긴태그이름입니다', '두번째도꽤길게써본태그입니다요', '세번째'])).toEqual(['아주아주아주아주아주아주긴태그이름입니다']);
    expect(shareTags([])).toEqual([]);
  });
});
