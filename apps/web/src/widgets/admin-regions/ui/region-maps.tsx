'use client';

import { useState } from 'react';
import { countryName, formatNumber, KOREA, regionName, UNKNOWN_COUNTRY, type PlaceCount } from '@shared/lib';
import { KOREA_MAP, WORLD_COUNTRY_POINTS, WORLD_MAP } from '../lib/map-data';
import { fillStep, pinSize, shortCount } from '../lib/scale';

interface Pin {
  code: string;
  label: string;
  count: number;
  x: number;
  y: number;
}

/** '서울 6명' 같은 한 줄 */
const say = (label: string, count: number, unit: string) => `${label} ${formatNumber(count)}${unit}`;

interface PinStyle {
  /** 핀 지름 범위(px) */
  min: number;
  max: number;
  /** 핀 아래 이름. 시도는 수도권이 붙어 있어 겹치므로 빼고, 이름은 손을 올렸을 때와 표로 봄 */
  labels: boolean;
}
const KOREA_PINS: PinStyle = { min: 16, max: 24, labels: false };
const WORLD_PINS: PinStyle = { min: 20, max: 30, labels: true };

/** 지도 위 핀. 크기가 달라도 숫자와 이름은 같은 글자 크기로 읽히게 SVG 가 아닌 HTML 로 얹음. 큰 핀을 먼저 그려 작은 핀이 가리지 않게 함 */
function Pins({ pins, width, height, unit, look, onPick }: { pins: Pin[]; width: number; height: number; unit: string; look: PinStyle; onPick: (text: string | null) => void }) {
  const largest = Math.max(0, ...pins.map((pin) => pin.count));
  return (
    <>
      {[...pins].sort((a, b) => b.count - a.count).map((pin) => {
        const size = pinSize(pin.count, largest, look.min, look.max);
        return (
          <span
            key={pin.code}
            className="region-pin"
            style={{ left: `${(pin.x / width) * 100}%`, top: `${(pin.y / height) * 100}%`, minWidth: size, height: size }}
            title={say(pin.label, pin.count, unit)}
            onPointerEnter={() => onPick(say(pin.label, pin.count, unit))}
            onPointerLeave={() => onPick(null)}
          >
            {shortCount(pin.count)}
            {look.labels && <span className="region-pin-label">{pin.label}</span>}
          </span>
        );
      })}
    </>
  );
}

/** 지도가 무엇을 보여 주는지 화면 낭독기에 읽어 줄 한 줄 */
const summaryOf = (pins: Pin[], unit: string) => (pins.length ? pins.map((pin) => say(pin.label, pin.count, unit)).join(', ') : '아직 없음');

function Readout({ text, hint }: { text: string | null; hint: string }) {
  return (
    <p className="region-readout" aria-live="polite">
      {text ?? hint}
    </p>
  );
}

/** 대한민국 시도. 많이 온 시도일수록 진한 파랑, 수는 핀으로 */
export function KoreaMap({ regions, unit }: { regions: PlaceCount[]; unit: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const counts = new Map(regions.map((row) => [row.code, row.count]));
  const largest = Math.max(0, ...regions.map((row) => row.count));
  const pins = KOREA_MAP.regions.flatMap((region) => {
    const count = counts.get(region.code) ?? 0;
    return count ? [{ code: region.code, label: regionName(region.code), count, x: region.x, y: region.y }] : [];
  });
  return (
    <>
      <div className="region-map is-korea" role="img" aria-label={`대한민국 시도별 지도. ${summaryOf(pins, unit)}`}>
        <svg viewBox={`0 0 ${KOREA_MAP.width} ${KOREA_MAP.height}`} aria-hidden="true">
          {KOREA_MAP.regions.map((region) => {
            const count = counts.get(region.code) ?? 0;
            const step = fillStep(count, largest);
            return (
              <path
                key={region.code}
                d={region.d}
                className="region-shape"
                style={{ fill: step ? `var(--map-${step})` : 'var(--map-land)' }}
                onPointerEnter={() => setPicked(say(regionName(region.code), count, unit))}
                onPointerLeave={() => setPicked(null)}
              />
            );
          })}
        </svg>
        <Pins pins={pins} width={KOREA_MAP.width} height={KOREA_MAP.height} unit={unit} look={KOREA_PINS} onPick={setPicked} />
      </div>
      <Readout text={picked} hint="시도에 손을 올리면 수가 보여요" />
    </>
  );
}

/** 해외 나라. 대한민국은 왼쪽 시도 지도에 있으므로 빼고, 나라 대표 위치에 핀 */
export function WorldMap({ countries, unit }: { countries: PlaceCount[]; unit: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const pins = countries.flatMap((row) => {
    const point = row.code === KOREA || row.code === UNKNOWN_COUNTRY ? undefined : WORLD_COUNTRY_POINTS[row.code];
    return point ? [{ code: row.code, label: countryName(row.code), count: row.count, x: point[0], y: point[1] }] : [];
  });
  return (
    <>
      <div className="region-map is-world" role="img" aria-label={`해외 나라별 지도. ${summaryOf(pins, unit)}`}>
        <svg viewBox={`0 0 ${WORLD_MAP.width} ${WORLD_MAP.height}`} aria-hidden="true">
          <path d={WORLD_MAP.d} className="region-shape is-world" />
        </svg>
        <Pins pins={pins} width={WORLD_MAP.width} height={WORLD_MAP.height} unit={unit} look={WORLD_PINS} onPick={setPicked} />
      </div>
      <Readout text={picked} hint="핀에 손을 올리면 나라와 수가 보여요" />
    </>
  );
}
