import { useSyncExternalStore } from 'react';
import { BULB_COLORS, edgeStrands, garland, GARLAND_HEIGHT, type Garland } from '../lib/lights';

// 창 넓이나 페이지 길이가 바뀌면(창 크기 조절, 스크롤바가 생김, 글을 불러오거나 다른 페이지로 옮김) 전구를 다시 놓음
// 넓이는 스크롤바를 뺀 넓이라 가로 스크롤이 생기지 않고, 길이는 body 로 재서 전구 줄(absolute) 자신이 페이지를 늘이지 않음
const subscribe = (onChange: () => void) => {
  const watch = new ResizeObserver(onChange);
  watch.observe(document.body);
  return () => watch.disconnect();
};
const pageWidth = () => document.documentElement.clientWidth;
const pageHeight = () => document.body.offsetHeight;

/** 위쪽 줄을 옆으로 눕혀 세로로 늘어뜨림. 왼쪽은 전구가 오른쪽을, 오른쪽은 왼쪽을 향함 */
const SIDEWAYS = {
  left: 'matrix(0 1 1 0 0 0)',
  right: `matrix(0 1 -1 0 ${GARLAND_HEIGHT} 0)`,
};

/** 책상 맨 위 가장자리에 늘어놓은 전구 줄. 종이와 테이프 밑에 깔리고, 색 순서대로 돌아가며 반짝임
 *  넓은 화면에서는 양옆 여백에도 띄엄띄엄 늘어뜨림 (christmas-sky.css 에서 1024px 이상만 보임) */
export function StringLights() {
  const width = useSyncExternalStore(subscribe, pageWidth, () => 0);
  const height = useSyncExternalStore(subscribe, pageHeight, () => 0);
  if (!width) return null;
  return (
    <>
      <svg className="xmas-lights" width={width} height={GARLAND_HEIGHT} viewBox={`0 0 ${width} ${GARLAND_HEIGHT}`} aria-hidden="true" focusable="false">
        <defs>
          {/* 전구 둘레로 번지는 빛. 색마다 하나씩 두고 currentColor 로 그 색을 받음. 양옆 줄도 이것을 씀 */}
          {Array.from({ length: BULB_COLORS }, (_, color) => (
            <radialGradient key={color} id={`xmas-glow-${color}`} className={`bulb-c${color}`}>
              <stop offset="0" stopColor="currentColor" stopOpacity=".75" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <Strand {...garland(width)} />
      </svg>
      {edgeStrands(height).map((strand) => (
        <svg
          key={`${strand.side}-${strand.top}`}
          className="xmas-lights xmas-edge"
          style={{ top: strand.top, left: strand.side === 'left' ? 0 : width - GARLAND_HEIGHT }}
          width={GARLAND_HEIGHT}
          height={strand.length}
          viewBox={`0 0 ${GARLAND_HEIGHT} ${strand.length}`}
          aria-hidden="true"
          focusable="false"
        >
          <g transform={SIDEWAYS[strand.side]}>
            <Strand {...garland(strand.length)} />
          </g>
        </svg>
      ))}
    </>
  );
}

/** 처진 줄 하나와 거기 매달린 전구들 */
function Strand({ path, bulbs }: Garland) {
  return (
    <>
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
    </>
  );
}
