'use client';

import { useChristmasSeason } from '@shared/lib';

/** 크리스마스 시즌(12월 1일부터 25일)에 로고 테이프 왼쪽 위에 걸친 산타 모자. 장식이라 화면 읽기 프로그램에는 감춤 */
export function SantaHat() {
  const on = useChristmasSeason();
  if (!on) return null;
  return (
    <svg className="brand-hat" viewBox="0 0 44 34" aria-hidden="true" focusable="false">
      <path className="brand-hat-red" d="M6 24 Q10 7 25 5 Q35 4 40 12 Q32 10 30 14 Q33 19 33 23 Q20 20 6 24 Z" />
      <path className="brand-hat-fur" d="M3 24 Q19 19 35 23 L35 30 Q19 26 3 31 Z" />
      <circle className="brand-hat-fur" cx="40" cy="13" r="3.8" />
    </svg>
  );
}
