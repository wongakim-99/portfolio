'use client';

import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { prefersReducedMotion, readStore, writeStore } from '@shared/lib';
import { STICKERS, type StickerSpot } from './stickers';

// 스티커 끌어서 옮기기. 위치는 이 브라우저에만 저장함
// 움직이는 동안은 다시 그리지 않도록 React 상태 대신 요소의 --x, --y 를 바로 바꿈
// 위치는 모두 뚜껑 크기에 대한 % 로만 계산함. 페이지를 확대, 축소하면(사파리는 사이트마다 기억함) offsetLeft 같은 배치 단위와
// 포인터 좌표 단위가 달라져서, 둘을 섞으면 누르는 순간 오른쪽 스티커일수록 크게 튐
const STORE_KEY = 'stickers';
type SavedSpots = Record<string, StickerSpot>;

interface Drag {
  el: HTMLElement;
  /** 누른 곳과 스티커 왼쪽 위 모서리 사이 (뚜껑 크기에 대한 %) */
  dx: number;
  dy: number;
}

const place = (el: HTMLElement, { x, y }: StickerSpot) => {
  el.style.setProperty('--x', x);
  el.style.setProperty('--y', y);
};
const spotOf = (el: HTMLElement): StickerSpot => ({ x: el.style.getPropertyValue('--x'), y: el.style.getPropertyValue('--y') });

/** 지금 자리(%). 읽을 수 없으면 배치 단위끼리 나눠 비율로 */
function percentOf(el: HTMLElement, lid: HTMLElement) {
  const x = parseFloat(el.style.getPropertyValue('--x'));
  const y = parseFloat(el.style.getPropertyValue('--y'));
  return {
    x: Number.isFinite(x) ? x : (el.offsetLeft / lid.offsetWidth) * 100,
    y: Number.isFinite(y) ? y : (el.offsetTop / lid.offsetHeight) * 100,
  };
}

/** 포인터 자리(%). 포인터 좌표와 뚜껑 상자는 둘 다 화면 단위라 확대와 상관없이 맞음 */
const pointerPercent = (event: PointerEvent, box: DOMRect) => ({ x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 });

/** 스티커가 뚜껑 밖으로 반쯤 넘어가는 것까지만 허용 */
function clampSpot(el: HTMLElement, lid: HTMLElement, x: number, y: number): StickerSpot {
  const halfW = (el.offsetWidth / lid.offsetWidth) * 50;
  const halfH = (el.offsetHeight / lid.offsetHeight) * 50;
  return {
    x: `${Math.min(Math.max(x, -halfW), 100 - halfW).toFixed(2)}%`,
    y: `${Math.min(Math.max(y, -halfH), 100 - halfH).toFixed(2)}%`,
  };
}

export function useStickerDrag() {
  const lidRef = useRef<HTMLDivElement>(null);
  const stickers = useRef(new Map<string, HTMLElement>());
  const drag = useRef<Drag | null>(null);
  const topLayer = useRef(10);
  const resetAnimations = useRef(new WeakMap<HTMLElement, Animation>());

  useEffect(() => {
    const lid = lidRef.current;
    const saved = readStore<SavedSpots>(STORE_KEY) ?? {};
    for (const [key, el] of stickers.current) {
      const spot = saved[key];
      if (!spot || !lid) continue;
      // 예전에 튀어서 뚜껑 밖에 저장된 자리도 안으로 들여 놓음
      place(el, spot);
      const { x, y } = percentOf(el, lid);
      place(el, clampSpot(el, lid, x, y));
    }
  }, []);

  const stickerRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (!el) return;
      stickers.current.set(key, el);
      return () => {
        stickers.current.delete(key);
      };
    },
    [],
  );

  const onPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const el = (event.target as Element).closest<HTMLElement>('.sticker');
    const lid = lidRef.current;
    if (!el || !lid || event.button !== 0) return;
    event.preventDefault();
    resetAnimations.current.get(el)?.finish();
    const spot = percentOf(el, lid);
    const at = pointerPercent(event, lid.getBoundingClientRect());
    drag.current = { el, dx: at.x - spot.x, dy: at.y - spot.y };
    el.setPointerCapture(event.pointerId);
    el.style.zIndex = String(++topLayer.current);
    el.classList.add('is-lifted');
  }, []);

  const onDrop = useCallback(() => {
    if (!drag.current) return;
    drag.current.el.classList.remove('is-lifted');
    drag.current = null;
    const spots: SavedSpots = {};
    for (const [key, el] of stickers.current) spots[key] = spotOf(el);
    writeStore(STORE_KEY, spots);
  }, []);

  const onPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const lid = lidRef.current;
    if (!drag.current || !lid) return;
    // 창 밖에서 버튼을 떼면 떼는 신호를 못 받을 수 있음. 버튼을 안 누른 채 움직이면 그때 내려놓아 스티커가 마우스를 따라다니지 않게 함
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      onDrop();
      return;
    }
    const { el, dx, dy } = drag.current;
    // 끄는 중에 화면이 스크롤돼도 튀지 않게 뚜껑 위치를 움직일 때마다 다시 잼
    const at = pointerPercent(event, lid.getBoundingClientRect());
    place(el, clampSpot(el, lid, at.x - dx, at.y - dy));
  }, [onDrop]);

  /** 처음 자리로 돌려놓음. 움직임을 줄이는 설정이 아니면 원래 자리까지 미끄러지듯 돌아감 */
  const reset = useCallback(() => {
    const list = STICKERS.flatMap((sticker) => {
      const el = stickers.current.get(sticker.key);
      return el ? [{ sticker, el }] : [];
    });
    const previous = list.map(({ el }) => el.getBoundingClientRect());
    // 화면에서 잰 거리를 스티커의 transform 단위로 바꾸는 비율. 페이지 확대가 없으면 1
    const lid = lidRef.current;
    const zoom = lid && lid.offsetWidth ? lid.getBoundingClientRect().width / lid.offsetWidth : 1;
    for (const { sticker, el } of list) {
      resetAnimations.current.get(el)?.cancel();
      place(el, sticker);
      el.style.zIndex = '';
    }
    if (!prefersReducedMotion()) {
      list.forEach(({ sticker, el }, index) => {
        const before = previous[index];
        if (!before) return;
        const after = el.getBoundingClientRect();
        const dx = (before.left - after.left) / zoom;
        const dy = (before.top - after.top) / zoom;
        if (Math.hypot(dx, dy) < 2) return;
        const animation = el.animate(
          [{ transform: `translate(${dx}px, ${dy}px) rotate(${sticker.r})` }, { transform: `translate(0, 0) rotate(${sticker.r})` }],
          // 차례로 출발하는 동안(delay) 첫 장면을 붙잡아 둠. 없으면 기다리는 사이 제자리에 먼저 나타났다가 되돌아가서 튐
          { duration: 420, delay: index * 18, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' },
        );
        resetAnimations.current.set(el, animation);
        const clear = () => {
          if (resetAnimations.current.get(el) === animation) resetAnimations.current.delete(el);
        };
        animation.addEventListener('finish', clear, { once: true });
        animation.addEventListener('cancel', clear, { once: true });
      });
    }
    writeStore(STORE_KEY, null);
  }, []);

  return {
    lidRef,
    stickerRef,
    // 붙잡기가 풀려도(lostpointercapture) 내려놓음
    lidHandlers: { onPointerDown, onPointerMove, onPointerUp: onDrop, onPointerCancel: onDrop, onLostPointerCapture: onDrop },
    reset,
  };
}
