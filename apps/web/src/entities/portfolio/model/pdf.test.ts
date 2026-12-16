import { describe, expect, it } from 'vitest';
import { pdfHref } from './pdf';

describe('포트폴리오 PDF 주소', () => {
  it('고친 적이 없으면 그냥 주소, 고쳤으면 고친 시각마다 다른 주소', () => {
    expect(pdfHref(null)).toBe('/gawon-portfolio.pdf');
    const first = pdfHref('2026-12-17T01:00:00.000Z');
    expect(first).toMatch(/^\/gawon-portfolio\.pdf\?v=[0-9a-z]+$/);
    expect(pdfHref('2026-12-17T01:00:01.000Z')).not.toBe(first);
  });
});
