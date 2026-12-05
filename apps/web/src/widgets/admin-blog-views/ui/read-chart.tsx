'use client';

import { useEffect, useRef, useState } from 'react';
import type { BlogReadStats } from '@entities/blog-post';

type Day = BlogReadStats['daily'][number];

const HEIGHT = 140;
const TOP = 14;
const BOTTOM = 22;
const LEFT = 26;
// 좁은 화면은 막대가 너무 가늘어져서 최근 2주만 보여 줌
const NARROW = 480;

const label = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;
const short = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

// 위 두 모서리만 둥근 막대. 바닥은 기준선에 붙음
function bar(x: number, width: number, top: number, bottom: number) {
  const r = Math.min(2, width / 2, bottom - top);
  return `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${bottom}Z`;
}

/** 최근 날짜별 열어 본 수와 끝까지 읽은 수. 날마다 막대 두 개, 막대 칸에 손을 올리면 그날 숫자 */
export function ReadChart({ daily }: { daily: Day[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry?.contentRect.width ?? 0)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const days = width && width < NARROW ? daily.slice(-14) : daily;
  const max = Math.max(1, ...days.map((day) => Math.max(day.opened, day.finished)));
  const plot = Math.max(0, width - LEFT);
  const slot = days.length ? plot / days.length : 0;
  const barWidth = Math.max(2, Math.min(8, (slot - 4) / 2));
  const baseline = HEIGHT - BOTTOM;
  const y = (value: number) => baseline - (value / max) * (baseline - TOP);
  const picked = hover === null ? null : days[hover];

  return (
    <figure className="read-chart">
      <figcaption className="read-chart-legend">
        <span>
          <i className="read-swatch is-open" aria-hidden="true" />
          열어 봄
        </span>
        <span>
          <i className="read-swatch is-finish" aria-hidden="true" />
          끝까지 읽음
        </span>
        <span className="read-chart-range">최근 {days.length}일</span>
      </figcaption>
      <div ref={box} className="read-chart-box" onPointerLeave={() => setHover(null)}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={`최근 ${days.length}일 날짜별 열어 본 수와 끝까지 읽은 수. 아래 표에 숫자가 있어요`}>
            <line className="read-grid" x1={LEFT} x2={width} y1={TOP} y2={TOP} />
            <text className="read-axis" x={LEFT - 6} y={TOP + 4} textAnchor="end">
              {max}
            </text>
            <text className="read-axis" x={LEFT - 6} y={baseline + 4} textAnchor="end">
              0
            </text>
            {days.map((day, index) => {
              const left = LEFT + index * slot;
              const center = left + slot / 2;
              return (
                <g key={day.day}>
                  {hover === index && <rect className="read-hover" x={left} y={TOP - 6} width={slot} height={baseline - TOP + 6} />}
                  {day.opened > 0 && <path className="read-bar is-open" d={bar(center - barWidth - 1, barWidth, y(day.opened), baseline)} />}
                  {day.finished > 0 && <path className="read-bar is-finish" d={bar(center + 1, barWidth, y(day.finished), baseline)} />}
                  {/* 막대보다 넓은 손 닿는 칸 */}
                  <rect x={left} y={0} width={slot} height={HEIGHT} fill="transparent" onPointerEnter={() => setHover(index)} onPointerDown={() => setHover(index)} />
                </g>
              );
            })}
            <line className="read-baseline" x1={LEFT} x2={width} y1={baseline} y2={baseline} />
            {[0, Math.floor((days.length - 1) / 2), days.length - 1].map((index) => {
              const day = days[index];
              if (!day) return null;
              const anchor = index === 0 ? 'start' : index === days.length - 1 ? 'end' : 'middle';
              const x = index === 0 ? LEFT : index === days.length - 1 ? width : LEFT + index * slot + slot / 2;
              return (
                <text key={day.day} className="read-axis" x={x} y={HEIGHT - 6} textAnchor={anchor}>
                  {short(day.day)}
                </text>
              );
            })}
          </svg>
        )}
        {/* 말풍선은 고른 칸을 가리지 않게 오른쪽 절반이면 칸 왼쪽에, 왼쪽 절반이면 칸 오른쪽에 띄움 */}
        {picked && hover !== null && (
          <div
            className="read-tip"
            style={hover >= days.length / 2 ? { right: width - (LEFT + hover * slot) + 6 } : { left: LEFT + (hover + 1) * slot + 6 }}
          >
            <b>{label(picked.day)}</b>
            <span>열어 봄 {picked.opened}명</span>
            <span>끝까지 읽음 {picked.finished}명</span>
          </div>
        )}
      </div>
      <details className="read-chart-table">
        <summary>날짜별 숫자 보기</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">날짜</th>
              <th scope="col">열어 봄</th>
              <th scope="col">끝까지 읽음</th>
            </tr>
          </thead>
          <tbody>
            {[...daily].reverse().map((day) => (
              <tr key={day.day}>
                <td>{label(day.day)}</td>
                <td>{day.opened}명</td>
                <td>{day.finished}명</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
