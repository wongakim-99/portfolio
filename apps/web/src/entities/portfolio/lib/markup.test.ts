import { describe, expect, it } from 'vitest';
import { fromMarkup, joinList, splitList, toMarkup } from './markup';

describe('포트폴리오 편집기 글자 표시', () => {
  it('형광펜과 손글씨 메모를 글자로 바꿨다가 그대로 되돌림', () => {
    const value = ['문서 OCR을 ', { mark: '1분 이내' }, '로 단축 ', { pen: '(2026.11)' }] as const;
    const text = toMarkup(value);
    expect(text).toBe('문서 OCR을 ==1분 이내==로 단축 {{(2026.11)}}');
    expect(fromMarkup(text)).toEqual(value);
  });

  it('표시가 없으면 그냥 문자열', () => {
    expect(fromMarkup('그냥 한 줄')).toBe('그냥 한 줄');
    expect(toMarkup('그냥 한 줄')).toBe('그냥 한 줄');
  });

  it('짝이 맞지 않는 표시는 글자로 둠', () => {
    expect(fromMarkup('==열기만 하고 {{ 닫지 않음')).toBe('==열기만 하고 {{ 닫지 않음');
  });

  it('쉼표 목록은 괄호 안의 쉼표를 나누지 않음', () => {
    expect(splitList('Java 17, AWS (EB, ALB, RDS, S3),  , JMeter')).toEqual(['Java 17', 'AWS (EB, ALB, RDS, S3)', 'JMeter']);
    expect(joinList(['Java', 'AWS (EB, ALB)'])).toBe('Java, AWS (EB, ALB)');
  });
});
