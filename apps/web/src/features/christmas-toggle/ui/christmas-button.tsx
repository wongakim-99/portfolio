'use client';

import { cx, setChristmasDecor, useChristmasDecor, useChristmasSeason } from '@shared/lib';
import { Snowflake } from './snowflake';
import './christmas-toggle.css';

/** 크리스마스 시즌에만 상단 바 스탠드 옆에 생기는 눈송이. 누르면 장식(전구, 눈, 썰매, 산타 모자, LP)을 끄고 켜고 이 브라우저에 남김 */
export function ChristmasButton({ className }: { className?: string }) {
  const season = useChristmasSeason();
  const on = useChristmasDecor();
  if (!season) return null;
  return (
    <button
      className={cx('xmas-toggle', className)}
      type="button"
      aria-label="크리스마스 장식"
      aria-pressed={on}
      title={on ? '크리스마스 장식 끄기' : '크리스마스 장식 켜기'}
      onClick={() => setChristmasDecor(!on)}
    >
      <Snowflake />
    </button>
  );
}
