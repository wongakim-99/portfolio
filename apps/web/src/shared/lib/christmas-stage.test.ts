import { describe, expect, it, vi } from 'vitest';
import { CHRISTMAS_SCRIPT, christmasStage, daysUntilChristmas, DECOR_KEY } from './christmas-stage';

const at = (iso: string) => new Date(iso).getTime();

/** 가짜 저장소 */
const store = (saved: Record<string, string>) => ({
  getItem: (key: string) => saved[key] ?? null,
  setItem: (key: string, value: string) => {
    saved[key] = value;
  },
});

/** 그리기 전 스크립트를 가짜 브라우저에서 돌려 html 에 붙은 data-* 를 돌려줌 */
function runScript(search: string, saved: Record<string, string> = {}, local: Record<string, string> = {}) {
  const dataset: Record<string, string> = {};
  new Function('document', 'location', 'sessionStorage', 'localStorage', CHRISTMAS_SCRIPT)({ documentElement: { dataset } }, { search }, store(saved), store(local));
  return dataset;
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
    expect(runScript('?christmas=1', saved).xmas).toBe('day');
    expect(runScript('', saved).xmas).toBe('day');
    expect(runScript('?christmas=0', saved).xmas).toBeUndefined();
  });

  it('장식을 꺼 둔 브라우저는 단계는 남기고 장식만 숨김. 미리보기를 켠 탭은 그대로 보임', () => {
    const off = { [DECOR_KEY]: '"off"' };
    const hidden = runScript('?christmas=0', {}, off);
    expect(hidden.xmasDecor).toBeUndefined();
    const preview = runScript('?christmas=1', {}, off);
    expect(preview.xmas).toBe('day');
    expect(preview.xmasDecor).toBeUndefined();
    // 시즌 날짜로 맞춰 두고 확인함
    vi.useFakeTimers({ now: new Date('2026-12-13T03:00:00Z') });
    try {
      expect(runScript('', {}, off)).toEqual({ xmas: 'season', xmasDecor: 'off' });
      expect(runScript('', {}, {})).toEqual({ xmas: 'season' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('남은 날은 당일 0, 지나면 다음 해 크리스마스까지', () => {
    expect(daysUntilChristmas(new Date('2026-12-13T03:00:00Z'))).toBe(12);
    expect(daysUntilChristmas(new Date('2026-12-24T16:00:00Z'))).toBe(0);
    expect(daysUntilChristmas(new Date('2026-12-26T03:00:00Z'))).toBe(364);
  });
});
