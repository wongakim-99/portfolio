'use client';

import { setChristmasDecor, useChristmasDecor, useChristmasSeason } from '@shared/lib';
import { Snowflake } from './snowflake';
import './christmas-toggle.css';

/** 내 페이지 '화면 설정' 의 한 줄. 크리스마스 시즌에만 보이고, 상단 바 눈송이와 같은 값을 끄고 켬 */
export function ChristmasSetting() {
  const season = useChristmasSeason();
  const on = useChristmasDecor();
  if (!season) return null;
  return (
    <label className="xmas-setting" data-on={on}>
      <span className="xmas-setting-art" aria-hidden="true">
        <Snowflake />
      </span>
      <span className="xmas-setting-text">
        <b>크리스마스 장식 보이기</b>
        <span>12월 25일까지 나오는 전구 줄, 눈, 산타 썰매, 왼쪽 아래 LP. 상단 바 눈송이로도 끄고 켤 수 있고, 이 브라우저에 남아요.</span>
      </span>
      <input className="xmas-switch" type="checkbox" role="switch" checked={on} onChange={(event) => setChristmasDecor(event.target.checked)} />
    </label>
  );
}
