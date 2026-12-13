'use client';

import { useEffect, useRef, useState } from 'react';
import { daysUntilChristmas, prefersReducedMotion, useChristmas, useChristmasDecor } from '@shared/lib';
import { flakeCount, makeFlake, newFlight, nextFlightDelay, sleighAt, stepFlake, type Flake, type Flight } from '../lib/sky';
import { StringLights } from './string-lights';
import './christmas-sky.css';

/** 썰매 그림의 가로(px). 그림 파일(public/xmas/santa-sleigh.svg)이 700x200 이라 세로는 88px */
const ART_WIDTH = 308;
/** 페이지를 열고 첫 썰매가 지나가기까지 */
const FIRST_FLIGHT_MS = 2500;
/** 썰매 뒤로 반짝이를 흘리는 간격 */
const SPARK_EVERY_MS = 55;
const GREET_MS = 2600;
const MAX_DT = 0.05;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  gold: boolean;
}

interface Gift {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  angle: number;
}

interface Palette {
  /** 미리 그려 둔 눈송이 한 알 (flakeSprite) */
  flake: HTMLCanvasElement;
  /** 눈송이 크기 배율. 밝은 화면은 조금 키워 잘 보이게 함 */
  flakeSize: number;
  gold: string;
  fur: string;
  red: string;
}

/** 눈송이 그림의 한 변과 그 안의 흰 알 반지름. 둘레 그늘이 잘리지 않게 넉넉히 비움 */
const SPRITE = 64;
const SPRITE_CORE = 14;

// 눈송이 한 알을 그늘까지 한 번만 그려 두고 프레임마다 찍음. 160 송이에 매번 shadowBlur 를 쓰면 휴대폰이 버거움
// 밝은 화면은 흰 책상과 흰 종이 위에 흰 눈이라 안 보여서 둘레에 옅은 그늘(--xmas-snow-edge)을 두름. 어두운 화면은 그늘이 투명
function flakeSprite(snow: string, edge: string) {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  const paint = sprite.getContext('2d');
  if (!paint) return sprite;
  paint.fillStyle = snow;
  paint.shadowColor = edge;
  paint.shadowBlur = 12;
  paint.shadowOffsetY = 3;
  paint.beginPath();
  paint.arc(SPRITE / 2, SPRITE / 2, SPRITE_CORE, 0, Math.PI * 2);
  paint.fill();
  return sprite;
}

const readPalette = (): Palette => {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    flake: flakeSprite(token('--xmas-snow'), token('--xmas-snow-edge')),
    flakeSize: Number(token('--xmas-snow-size')) || 1,
    gold: token('--xmas-gold'),
    fur: token('--xmas-fur'),
    red: token('--xmas-red'),
  };
};

/** 크리스마스 시즌(12월 1일부터 25일)에 책상 위에 전구 줄을 두르고, 눈을 내리고, 가끔 산타 썰매가 위쪽을 지나감 (shared/lib 의 useChristmasDecor). 방문자가 끄면 사라짐 */
export function ChristmasSky() {
  const on = useChristmasDecor();
  if (!on) return null;
  return (
    <>
      <StringLights />
      <Sky />
    </>
  );
}

function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sleighRef = useRef<HTMLButtonElement>(null);
  /** 썰매를 누를 때마다 하나씩 쌓이고, 다음 프레임에 선물 상자로 떨어짐 */
  const giftRequests = useRef(0);
  const greetTimer = useRef<number | undefined>(undefined);
  const [still] = useState(prefersReducedMotion);
  const [greeting, setGreeting] = useState(false);
  // 썰매가 화면 오른쪽 절반에 있으면 쪽지를 순록 쪽(왼쪽)에 띄워 좁은 화면에서도 밖으로 나가지 않게 함
  const [bubbleSide, setBubbleSide] = useState<'left' | 'right'>('right');
  // 썰매를 누르면 보이는 인사. 당일이 아니면 크리스마스까지 남은 날을 알려 줌
  const christmas = useChristmas();
  const hello = christmas ? '호호호! 메리 크리스마스!' : `호호호! 크리스마스까지 D-${daysUntilChristmas()}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    const sleigh = sleighRef.current;
    const context = canvas?.getContext('2d');
    if (still || !canvas || !sleigh || !context) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      // 휴대폰은 스크롤할 때 주소창이 들어가고 나오며 높이만 조금씩 바뀜. 그때마다 캔버스를 새로 만들면 깜빡이고 버벅여서
      // 넓이가 그대로면 가장 컸던 높이를 계속 씀 (캔버스는 화면 아래로 조금 넘칠 뿐 보이지 않음)
      const nextWidth = window.innerWidth;
      const nextHeight = nextWidth === width ? Math.max(height, window.innerHeight) : window.innerHeight;
      if (nextWidth === width && nextHeight === height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const want = flakeCount(width, height);
      flakes = flakes.length ? flakes.slice(0, want) : [];
      while (flakes.length < want) flakes.push(makeFlake(width, height, Math.random));
    };
    resize();
    window.addEventListener('resize', resize);

    // 스탠드를 켜고 끄면 눈과 반짝이 색도 바뀜
    let palette = readPalette();
    const repaint = () => {
      palette = readPalette();
    };
    const themeWatch = new MutationObserver(repaint);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', repaint);

    const sparks: Spark[] = [];
    const gifts: Gift[] = [];
    let flight: Flight | null = null;
    let nextAt = performance.now() + FIRST_FLIGHT_MS;
    let lastSpark = 0;
    let last = performance.now();
    let frame = 0;

    const hideSleigh = () => {
      sleigh.style.visibility = 'hidden';
      sleigh.style.transform = `translate(${width + 400}px, -400px)`;
    };
    hideSleigh();

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // 탭을 오래 비웠다 돌아와도 한꺼번에 튀지 않게 한 프레임 시간을 묶음
      const dt = Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      const time = now / 1000;
      context.clearRect(0, 0, width, height);

      const scale = palette.flakeSize / SPRITE_CORE;
      for (const flake of flakes) {
        stepFlake(flake, dt, time, width, height, Math.random);
        context.globalAlpha = flake.alpha;
        const size = SPRITE * flake.r * scale;
        context.drawImage(palette.flake, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      context.globalAlpha = 1;

      if (!flight && now >= nextAt) flight = newFlight(now, width, height, ART_WIDTH, Math.random);
      if (flight) {
        const at = sleighAt(flight, now, width);
        if (at.done) {
          flight = null;
          nextAt = now + nextFlightDelay(Math.random);
          hideSleigh();
        } else {
          const scale = flight.scale;
          sleigh.style.visibility = 'visible';
          sleigh.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${at.angle}deg) scale(${scale})`;
          // 썰매 뒤쪽(오른쪽 아래 썰매 날 끝)에서 반짝이가 흘러나옴
          if (now - lastSpark > SPARK_EVERY_MS) {
            lastSpark = now;
            sparks.push({ x: at.x + 300 * scale, y: at.y + 80 * scale, vx: 30 + Math.random() * 30, vy: 6 + Math.random() * 18, life: 1, size: 1.6 + Math.random() * 2.2, gold: Math.random() > 0.4 });
          }
          for (; giftRequests.current > 0; giftRequests.current--) {
            // 산타 뒤 선물 자루에서 떨어짐
            gifts.push({ x: at.x + 272 * scale, y: at.y + 30 * scale, vx: -50 - Math.random() * 40, vy: -70, spin: (Math.random() - 0.5) * 6, angle: 0 });
          }
        }
      }
      giftRequests.current = 0;

      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i]!;
        spark.life -= dt / 1.3;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        const size = spark.size * spark.life;
        context.globalAlpha = spark.life;
        context.strokeStyle = spark.gold ? palette.gold : palette.fur;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(spark.x - size, spark.y);
        context.lineTo(spark.x + size, spark.y);
        context.moveTo(spark.x, spark.y - size);
        context.lineTo(spark.x, spark.y + size);
        context.stroke();
      }
      context.globalAlpha = 1;

      for (let i = gifts.length - 1; i >= 0; i--) {
        const gift = gifts[i]!;
        gift.vy += 420 * dt;
        gift.x += gift.vx * dt;
        gift.y += gift.vy * dt;
        gift.angle += gift.spin * dt;
        if (gift.y > height + 30) {
          gifts.splice(i, 1);
          continue;
        }
        context.save();
        context.translate(gift.x, gift.y);
        context.rotate(gift.angle);
        context.fillStyle = palette.red;
        context.fillRect(-7, -7, 14, 14);
        context.fillStyle = palette.gold;
        context.fillRect(-1.5, -7, 3, 14);
        context.fillRect(-7, -1.5, 14, 3);
        context.restore();
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      themeWatch.disconnect();
      scheme.removeEventListener('change', repaint);
      window.clearTimeout(greetTimer.current);
    };
  }, [still]);

  // 움직임을 줄이는 설정이면 눈도 썰매도 띄우지 않음
  if (still) return null;
  return (
    <>
      <canvas className="xmas-snow" ref={canvasRef} aria-hidden="true" />
      {/* 잠깐 지나가는 장식이라 키보드 순서에 넣지 않고 화면 읽기 프로그램에도 감춤 */}
      <button
        className="xmas-sleigh"
        ref={sleighRef}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setBubbleSide(box.left + box.width / 2 > window.innerWidth / 2 ? 'left' : 'right');
          giftRequests.current += 1;
          setGreeting(true);
          window.clearTimeout(greetTimer.current);
          greetTimer.current = window.setTimeout(() => setGreeting(false), GREET_MS);
        }}
      >
        <span className="sleigh-art" />
        {/* 맨 앞 순록(루돌프)의 빨간 코 */}
        <span className="sleigh-nose" />
        {greeting && (
          <span className="xmas-bubble" data-side={bubbleSide}>
            {hello}
          </span>
        )}
      </button>
    </>
  );
}
