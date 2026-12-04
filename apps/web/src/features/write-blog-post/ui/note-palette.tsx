'use client';

import { useEffect, useRef } from 'react';
import { cx } from '@shared/lib';
import { NOTE_COLOR_LABEL, NOTE_COLORS, type NoteColor } from '@entities/blog-post';
import type { NoteColorMark } from '../lib/editor-extensions';

/** 견본 다섯 개가 한 줄에 드는 너비. 도구 막대가 띄울 자리를 맞출 때도 씀 */
export const PALETTE_WIDTH = 214;

const CHOICES: (NoteColor | null)[] = [null, ...NOTE_COLORS];

interface NotePaletteProps {
  /** 도구 막대 왼쪽 끝에서 떨어진 자리(px) */
  left: number;
  color: NoteColor | null;
  background: NoteColor | null;
  /** null 이면 기본(색 빼기) */
  onPick: (kind: NoteColorMark, color: NoteColor | null) => void;
  onClose: () => void;
}

/** 노션의 색 고르기. 글자 색과 배경 색을 '기본'과 아홉 색 견본으로 늘어놓음. 누르는 동안 편집기 커서를 뺏지 않음 */
export function NotePalette({ left, color, background, onPick, onClose }: NotePaletteProps) {
  const ref = useRef<HTMLDivElement>(null);

  // 바깥을 누르거나 Esc 를 누르면 닫음. 커서가 편집기에 남아 있어서 Esc 는 문서에서 받음
  // 색 단추는 빼고 봄. 단추가 스스로 열고 닫는데, 여기서 먼저 닫으면 단추가 다시 열어 버림
  useEffect(() => {
    const down = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!ref.current?.contains(target) && !target.closest?.('.md-tool-color')) onClose();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const swatches = (kind: NoteColorMark, current: NoteColor | null) => (
    <div className="md-palette-grid">
      {CHOICES.map((choice) => {
        const name = `${choice ? NOTE_COLOR_LABEL[choice] : '기본'} ${kind === 'noteColor' ? '글자' : '배경'}`;
        const look = choice && (kind === 'noteColor' ? { color: `var(--note-${choice})` } : { background: `var(--note-${choice}-bg)` });
        return (
          <button
            key={choice ?? 'none'}
            type="button"
            className={cx('md-swatch', current === choice && 'is-on')}
            style={look || undefined}
            title={name}
            aria-label={name}
            aria-pressed={current === choice}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(kind, choice)}
          >
            A
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={ref} className="md-palette" role="group" aria-label="글자 색과 배경 색" style={{ left }}>
      <p className="md-palette-title">글자 색</p>
      {swatches('noteColor', color)}
      <p className="md-palette-title">배경 색</p>
      {swatches('noteBackground', background)}
    </div>
  );
}
