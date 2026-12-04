'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { cx, prefersReducedMotion } from '@shared/lib';
import { clampView, FIT, MAX_SCALE, zoomAt, type Point, type View } from './zoom';
import './image-viewer.css';

export interface ViewerImage {
  src: string;
  alt: string;
  caption?: string;
}

interface ImageViewerProps {
  images: ViewerImage[];
  start: number;
  /** 누른 사진이 있던 자리. 주면 그 자리에서 커지며 열림 */
  origin?: DOMRect;
  onClose: () => void;
}

const STEP = 1.5;
const CLOSE_MS = 160;
// 이만큼 넘게 끌었으면 누른 것이 아니라 끈 것으로 봄
const TAP_SLOP = 6;
const SWIPE = 60;

const ICONS = {
  out: <path d="M5 12h14" />,
  in: <path d="M12 5v14M5 12h14" />,
  open: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  prev: <path d="m15 5-7 7 7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
} satisfies Record<string, ReactNode>;

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {ICONS[name]}
  </svg>
);

/**
 * 사진을 새 탭 대신 그 자리에서 크게 봄 (노션의 사진 보기와 같은 쓰임)
 * 누르면 확대, 끌어서 이동, 두 손가락이나 트랙패드로 오므려 배율 조절, 좌우 화살표와 옆으로 밀기로 다른 사진, Esc 나 빈 곳을 누르면 닫힘
 */
export function ImageViewer({ images, start, origin, onClose }: ImageViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [index, setIndex] = useState(start);
  // smooth 는 버튼과 클릭처럼 한 번에 바뀔 때만 켬. 끌거나 오므리는 동안은 손을 바로 따라와야 함
  const [state, setState] = useState({ view: FIT, smooth: false });
  const [closing, setClosing] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ start: { x: 0, y: 0 }, travel: 0, pinched: false });
  const image = images[index];
  const zoomed = state.view.scale > 1;

  // 창 안의 좌표를 사진 자리 한가운데 기준으로 바꿈
  const toFrame = useCallback((x: number, y: number): Point => {
    const box = frameRef.current?.getBoundingClientRect();
    return box ? { x: x - box.left - box.width / 2, y: y - box.top - box.height / 2 } : { x: 0, y: 0 };
  }, []);

  const move = useCallback((next: (view: View) => View, smooth: boolean) => {
    setState((current) => {
      const dialog = dialogRef.current;
      const frame = frameRef.current?.getBoundingClientRect();
      const img = imageRef.current;
      const view = next(current.view);
      if (!dialog || !frame || !img) return { view, smooth };
      const base = { width: img.offsetWidth, height: img.offsetHeight };
      const screen = { width: dialog.clientWidth, height: dialog.clientHeight };
      return { view: clampView(view, base, screen, { x: frame.left + frame.width / 2, y: frame.top + frame.height / 2 }), smooth };
    });
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    // 흐려지는 동안 기다렸다가 닫음. 닫히면 브라우저가 포커스를 누른 사진 링크로 돌려줌
    window.setTimeout(() => dialogRef.current?.close(), prefersReducedMotion() ? 0 : CLOSE_MS);
  }, []);

  const go = (step: number) => {
    const next = index + step;
    if (next < 0 || next >= images.length) return;
    setIndex(next);
    setState({ view: FIT, smooth: false });
  };

  const zoomBy = (ratio: number) => move((view) => zoomAt(view, view.scale * ratio, { x: 0, y: 0 }), true);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const img = imageRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    if (!origin || !img || prefersReducedMotion()) return;
    // 본문 사진 자리에서 화면 가운데로 커지며 날아옴
    const fly = () => {
      const to = img.getBoundingClientRect();
      if (!to.width || !to.height) return;
      const dx = origin.left + origin.width / 2 - (to.left + to.width / 2);
      const dy = origin.top + origin.height / 2 - (to.top + to.height / 2);
      img.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${origin.width / to.width})` }, { transform: 'none' }], {
        duration: 260,
        easing: 'cubic-bezier(.2, .8, .2, 1)',
      });
    };
    if (img.complete) fly();
    else img.addEventListener('load', fly, { once: true });
    return () => img.removeEventListener('load', fly);
  }, [origin]);

  // React 의 onWheel 은 passive 라 페이지 스크롤을 막지 못해 직접 붙임
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : 1;
      // 트랙패드로 오므리기와 Ctrl 휠은 ctrlKey 가 붙어 옴
      if (event.ctrlKey) {
        const point = toFrame(event.clientX, event.clientY);
        move((view) => zoomAt(view, view.scale * Math.exp(-event.deltaY * unit * 0.01), point), false);
      } else {
        move((view) => (view.scale > 1 ? { ...view, x: view.x - event.deltaX * unit, y: view.y - event.deltaY * unit } : view), false);
      }
    };
    dialog.addEventListener('wheel', wheel, { passive: false });
    return () => dialog.removeEventListener('wheel', wheel);
  }, [move, toFrame]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    if (pointers.current.size === 0) gesture.current = { start: point, travel: 0, pinched: false };
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size > 1) gesture.current.pinched = true;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    const others = [...pointers.current].filter(([id]) => id !== event.pointerId).map(([, point]) => point);
    pointers.current.set(event.pointerId, now);
    gesture.current.travel += Math.hypot(now.x - last.x, now.y - last.y);
    const other = others.length === 1 ? others[0] : undefined;
    if (other) {
      // 두 손가락: 손가락 사이가 벌어진 만큼 키우고, 가운데가 움직인 만큼 같이 옮김
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      if (!before) return;
      const anchor = toFrame((last.x + other.x) / 2, (last.y + other.y) / 2);
      const shift = { x: (now.x - last.x) / 2, y: (now.y - last.y) / 2 };
      move((view) => {
        const next = zoomAt(view, view.scale * (after / before), anchor);
        return { ...next, x: next.x + shift.x, y: next.y + shift.y };
      }, false);
    } else if (others.length === 0) {
      move((view) => (view.scale > 1 ? { ...view, x: view.x + now.x - last.x, y: view.y + now.y - last.y } : view), false);
    }
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size > 0) return;
    const { start: from, pinched } = gesture.current;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    // 맞춘 크기일 때 옆으로 밀면 다른 사진
    if (!zoomed && !pinched && Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }

  // 끌기를 잡아 두면(pointer capture) 클릭 대상이 늘 사진 칸이 되므로, 사진 위를 눌렀는지는 자리로 가림
  function onStageClick(event: MouseEvent<HTMLDivElement>) {
    if (gesture.current.travel > TAP_SLOP) return;
    const img = imageRef.current;
    const box = img?.getBoundingClientRect();
    const onImage = box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!img || !onImage) return close();
    if (zoomed) return move(() => FIT, true);
    // 줄여서 보이던 사진은 원래 픽셀 크기까지, 작은 사진은 두 배로 키움
    const actual = img.naturalWidth / Math.max(1, img.offsetWidth);
    const point = toFrame(event.clientX, event.clientY);
    move((view) => zoomAt(view, Math.max(2, actual), point), true);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else if (event.key === '+' || event.key === '=') zoomBy(STEP);
    else if (event.key === '-') zoomBy(1 / STEP);
    else if (event.key === '0') move(() => FIT, true);
    else return;
    event.preventDefault();
  }

  if (!image) return null;
  return (
    <dialog
      ref={dialogRef}
      className={cx('image-viewer', zoomed && 'is-zoomed', closing && 'is-closing')}
      aria-label="사진 크게 보기"
      tabIndex={-1}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={onKeyDown}
    >
      <div className="image-viewer-shade" />
      <div
        className="image-viewer-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onStageClick}
      >
        <div className="image-viewer-frame" ref={frameRef}>
          {/* 글 사진은 API 가 줄여 둔 파일이라 next/image 최적화를 거치지 않음 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={image.src}
            ref={imageRef}
            src={image.src}
            alt={image.alt}
            draggable={false}
            className={cx(state.smooth && 'is-smooth')}
            style={{ transform: `translate(${state.view.x}px, ${state.view.y}px) scale(${state.view.scale})` }}
          />
        </div>
      </div>
      <div className="image-viewer-bar">
        {images.length > 1 && (
          <span className="image-viewer-count">
            {index + 1} / {images.length}
          </span>
        )}
        <div className="image-viewer-tools">
          <button type="button" className="image-viewer-tool" onClick={() => zoomBy(1 / STEP)} disabled={!zoomed} aria-label="작게" title="작게 (-)">
            <Icon name="out" />
          </button>
          <button type="button" className="image-viewer-tool is-scale" onClick={() => move(() => FIT, true)} disabled={!zoomed} title="화면에 맞추기 (0)">
            {Math.round(state.view.scale * 100)}%
          </button>
          <button type="button" className="image-viewer-tool" onClick={() => zoomBy(STEP)} disabled={state.view.scale >= MAX_SCALE} aria-label="크게" title="크게 (+)">
            <Icon name="in" />
          </button>
          <a className="image-viewer-tool is-gap" href={image.src} target="_blank" rel="noopener noreferrer" aria-label="새 탭에서 열기" title="새 탭에서 열기">
            <Icon name="open" />
          </a>
          <button type="button" className="image-viewer-tool" onClick={close} aria-label="닫기" title="닫기 (Esc)">
            <Icon name="close" />
          </button>
        </div>
      </div>
      {index > 0 && (
        <button type="button" className="image-viewer-tool image-viewer-nav is-prev" onClick={() => go(-1)} aria-label="이전 사진">
          <Icon name="prev" />
        </button>
      )}
      {index < images.length - 1 && (
        <button type="button" className="image-viewer-tool image-viewer-nav is-next" onClick={() => go(1)} aria-label="다음 사진">
          <Icon name="next" />
        </button>
      )}
      {image.caption && <p className="image-viewer-caption">{image.caption}</p>}
    </dialog>
  );
}
