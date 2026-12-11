import { useEffect, useState } from 'react';
import { activeHeadingIndex } from '../lib/active-heading';

/** 지금 읽는 제목의 순서. 스크롤과 창 크기가 바뀔 때 한 프레임에 한 번만 제목 위치를 잼 */
export function useActiveHeading(ids: readonly string[]) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!ids.length) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const tops = ids.map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY);
      const root = document.documentElement;
      const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2;
      setActive(activeHeadingIndex(tops, undefined, atBottom));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ids]);

  return active;
}

/**
 * 목차 주소(#h-...)로 들어온 사람을 그 제목으로 옮김
 * 로그인한 사람은 본문을 브라우저에서 다시 받아서, 처음 페이지가 열릴 때는 브라우저가 옮겨 갈 제목이 아직 없음
 */
export function useHashHeading(ids: readonly string[]) {
  useEffect(() => {
    let id = '';
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (ids.includes(id)) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [ids]);
}
