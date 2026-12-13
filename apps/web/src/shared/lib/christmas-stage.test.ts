import { describe, expect, it } from 'vitest';
import { CHRISTMAS_SCRIPT, christmasStage, daysUntilChristmas } from './christmas-stage';

const at = (iso: string) => new Date(iso).getTime();

/** 그리기 전 스크립트를 가짜 브라우저에서 돌려 html 에 붙은 data-xmas 를 돌려줌 */
function runScript(search: string, saved: Record<string, string> = {}) {
  const dataset: Record<string, string> = {};
  const storage = {
    getItem: (key: string) => saved[key] ?? null,
    setItem: (key: string, value: string) => {
      saved[key] = value;
    },
  };
  new Function('document', 'location', 'sessionStorage', CHRISTMAS_SCRIPT)({ documentElement: { dataset } }, { search }, storage);
  return dataset.xmas;
}

describe('크리스마스 장식 단계', () => {
  it('서울 기준 12월 1일부터 24일은 시즌, 25일 하루는 당일', () => {
    expect(christmasStage(at('2026-11-30T14:59:59Z'), null)).toBe('off');
    expect(christmasStage(at('2026-11-30T15:00:00Z'), null)).toBe('season');
    expect(christmasStage(at('2026-12-24T14:59:59Z'), null)).toBe('season');
    expect(christmasStage(at('2026-12-24T15:00:00Z'), null)).toBe('day');
    expect(christmasStage(at('2026-12-25T14:59:59Z'), null)).toBe('day');
    expect(christmasStage(at('2026-12-25T15:00:00Z'), null)).toBe('off');
  });

  it('미리보기는 날짜보다 먼저', () => {
    expect(christmasStage(at('2026-07-01T03:00:00Z'), 'on')).toBe('day');
    expect(christmasStage(at('2026-12-25T03:00:00Z'), 'off')).toBe('off');
  });

  it('그리기 전 스크립트가 미리보기 값을 이 탭에 남기고 html 에 단계를 붙임', () => {
    const saved: Record<string, string> = {};
    expect(runScript('?christmas=1', saved)).toBe('day');
    expect(runScript('', saved)).toBe('day');
    expect(runScript('?christmas=0', saved)).toBeUndefined();
  });

  it('남은 날은 당일 0, 지나면 다음 해 크리스마스까지', () => {
    expect(daysUntilChristmas(new Date('2026-12-13T03:00:00Z'))).toBe(12);
    expect(daysUntilChristmas(new Date('2026-12-24T16:00:00Z'))).toBe(0);
    expect(daysUntilChristmas(new Date('2026-12-26T03:00:00Z'))).toBe(364);
  });
});
