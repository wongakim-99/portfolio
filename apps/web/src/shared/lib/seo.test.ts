import { describe, expect, it } from 'vitest';
import { clipText, jsonLdText } from './seo';

describe('검색 설명 자르기', () => {
  it('짧은 글은 공백만 한 칸으로 줄임', () => {
    expect(clipText('  첫 줄\n\n둘째   줄 ', 20)).toBe('첫 줄 둘째 줄');
  });

  it('긴 글은 낱말 경계에서 자르고 말줄임표를 붙여 길이를 넘지 않음', () => {
    const clipped = clipText('홈서버 노트북에 포트폴리오와 블로그를 올리고 배포까지 자동으로 돌립니다', 20);
    expect(clipped).toBe('홈서버 노트북에 포트폴리오와…');
    expect(clipped.length).toBeLessThanOrEqual(20);
  });

  it('띄어쓰기 없는 긴 글은 길이에 맞춰 자름', () => {
    expect(clipText('가'.repeat(30), 10)).toBe(`${'가'.repeat(9)}…`);
  });
});

describe('JSON-LD 글자', () => {
  it('제목 속 태그가 script 를 닫지 못하게 < 를 바꿈', () => {
    const text = jsonLdText({ headline: '</script><script>alert(1)</script>' });
    expect(text).not.toContain('<');
    expect(JSON.parse(text)).toEqual({ headline: '</script><script>alert(1)</script>' });
  });
});
