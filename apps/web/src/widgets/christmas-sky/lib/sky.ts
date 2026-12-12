// 크리스마스 하늘의 움직임 계산. 눈송이는 흔들리며 내리고, 썰매는 화면 오른쪽에서 왼쪽으로 출렁이며 지나감
// 그리는 일은 ui/christmas-sky.tsx 가 함. 여기는 숫자만 다뤄서 테스트할 수 있음

export interface Flake {
  x: number;
  y: number;
  /** 반지름(px). 클수록 가까워 보여 빨리 내림 */
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

export interface Flight {
  start: number;
  duration: number;
  baseY: number;
  scale: number;
  /** 썰매 그림의 가로(px, 줄이기 전) */
  artWidth: number;
}

/** 화면 넓이에 맞춘 눈송이 수. 휴대폰은 적게, 큰 모니터도 160 송이까지 */
export const flakeCount = (width: number, height: number) => Math.min(160, Math.max(24, Math.round((width * height) / 9000)));

/** top 이면 화면 위쪽 밖에서 새로 시작하고, 아니면 처음 켤 때처럼 화면 아무 데나 둠 */
export function makeFlake(width: number, height: number, random: () => number, top = false): Flake {
  const r = 0.8 + random() * random() * 2.6;
  return {
    x: random() * width,
    y: top ? -6 - random() * 40 : random() * height,
    r,
    speed: 16 + r * 13 + random() * 8,
    sway: 6 + random() * 16,
    phase: random() * Math.PI * 2,
    alpha: 0.45 + random() * 0.5,
  };
}

/** dt 초만큼 내림. 바닥 밑으로 나가면 위에서 다시 시작함 */
export function stepFlake(flake: Flake, dt: number, time: number, width: number, height: number, random: () => number) {
  flake.y += flake.speed * dt;
  flake.x += Math.sin(time * 0.8 + flake.phase) * flake.sway * dt;
  if (flake.y > height + 6) Object.assign(flake, makeFlake(width, height, random, true));
  if (flake.x < -6) flake.x += width + 12;
  if (flake.x > width + 6) flake.x -= width + 12;
}

/** 한 번 지나가는 썰매. 화면이 좁으면 작게, 조금 천천히 */
export function newFlight(now: number, width: number, height: number, artWidth: number, random: () => number): Flight {
  const scale = width < 720 ? 0.62 : 1;
  const speed = width < 720 ? 120 : 170;
  const top = Math.max(64, Math.min(170, height * 0.14));
  return {
    start: now,
    duration: ((width + 80 + artWidth * scale) / speed) * 1000,
    baseY: top + random() * Math.min(70, height * 0.1),
    scale,
    artWidth,
  };
}

/** 지금 썰매가 있는 곳(왼쪽 위 모서리)과 기울기(도). done 이면 화면 왼쪽 밖으로 다 나감 */
export function sleighAt(flight: Flight, now: number, width: number) {
  const progress = Math.max(0, (now - flight.start) / flight.duration);
  const wave = progress * Math.PI * 3;
  return {
    x: width + 40 - progress * (width + 80 + flight.artWidth * flight.scale),
    y: flight.baseY + Math.sin(wave) * 14 * flight.scale,
    angle: Math.cos(wave) * 3,
    done: progress >= 1,
  };
}

/** 썰매가 지나간 뒤 다음 썰매까지 기다리는 시간(ms). 35초에서 60초 사이 */
export const nextFlightDelay = (random: () => number) => 35_000 + random() * 25_000;
