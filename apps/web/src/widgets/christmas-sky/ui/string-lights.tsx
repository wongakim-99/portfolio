import { useSyncExternalStore } from 'react';
import { BULB_COLORS, garland, GARLAND_HEIGHT } from '../lib/lights';

// 창 넓이가 바뀌면 전구 수를 다시 셈. 스크롤바를 뺀 넓이라 가로 스크롤이 생기지 않음
const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};
const pageWidth = () => document.documentElement.clientWidth;

/** 책상 맨 위 가장자리에 늘어놓은 전구 줄. 종이와 테이프 밑에 깔리고, 색 순서대로 돌아가며 반짝임 */
export function StringLights() {
  const width = useSyncExternalStore(subscribe, pageWidth, () => 0);
  if (!width) return null;
  const { path, bulbs } = garland(width);
  return (
    <svg className="xmas-lights" width={width} height={GARLAND_HEIGHT} viewBox={`0 0 ${width} ${GARLAND_HEIGHT}`} aria-hidden="true" focusable="false">
      <defs>
        {/* 전구 둘레로 번지는 빛. 색마다 하나씩 두고 currentColor 로 그 색을 받음 */}
        {Array.from({ length: BULB_COLORS }, (_, color) => (
          <radialGradient key={color} id={`xmas-glow-${color}`} className={`bulb-c${color}`}>
            <stop offset="0" stopColor="currentColor" stopOpacity=".75" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <path className="lights-wire" d={path} />
      {bulbs.map((bulb, index) => (
        <g key={index} transform={`translate(${bulb.x} ${bulb.y}) rotate(${bulb.angle})`}>
          <g className={`bulb bulb-c${bulb.color}`} style={{ animationDelay: `${-bulb.color * 0.6}s` }}>
            <circle className="bulb-glow" cx="0" cy="9.5" r="12" fill={`url(#xmas-glow-${bulb.color})`} />
            <path className="bulb-glass" d="M0 3 C4.8 5 5 11.4 0 15 C-5 11.4 -4.8 5 0 3 Z" />
            <ellipse className="bulb-shine" cx="-1.5" cy="7.6" rx=".9" ry="2.1" />
          </g>
          <rect className="bulb-cap" x="-2.2" y="-.5" width="4.4" height="4.2" rx=".9" />
        </g>
      ))}
    </svg>
  );
}
