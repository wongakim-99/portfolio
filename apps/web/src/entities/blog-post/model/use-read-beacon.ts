'use client';

import { useEffect, type RefObject } from 'react';
import { recordBlogRead } from '../api/blog-posts';
import type { ReadTicket } from '../model/types';

// 사람이 움직였다는 신호. 헤드리스 봇과 미리보기는 이런 입력을 거의 만들지 않음
const HUMAN_INPUTS = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown'] as const;
const TICK_MS = 1_000;

/**
 * 조회수 신호. 표가 있는 글(셀 수 있는 사람이 읽을 수 있는 글)에서만 돎
 * - 열어 봄: 화면에 보인 시간이 openAfterMs 를 넘고 사람의 손짓이 한 번이라도 있으면
 * - 끝까지 읽음: 글 끝(end)이 화면에 들어온 적이 있고 보인 시간이 finishAfterMs 를 넘으면
 * 탭이 숨은 동안은 시간을 세지 않고, 자동화 브라우저(navigator.webdriver)는 보내지 않음. 서버가 표로 시간을 다시 잼
 */
export function useReadBeacon(postId: string, ticket: ReadTicket | null, end: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!ticket || navigator.webdriver) return;
    let visibleMs = 0;
    let touched = false;
    let reachedEnd = false;
    let sent: 'none' | 'open' | 'finish' = 'none';
    const send = (stage: 'open' | 'finish') => {
      sent = stage;
      recordBlogRead(postId, stage, ticket.token).catch(() => {});
    };

    const touch = () => {
      touched = true;
      HUMAN_INPUTS.forEach((name) => window.removeEventListener(name, touch));
    };
    HUMAN_INPUTS.forEach((name) => window.addEventListener(name, touch, { passive: true }));

    const target = end.current;
    const observer = target && 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) reachedEnd = true;
        })
      : null;
    if (target) observer?.observe(target);

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      visibleMs += TICK_MS;
      if (!touched) return;
      if (sent === 'none' && visibleMs >= ticket.openAfterMs) send('open');
      if (sent === 'open' && reachedEnd && visibleMs >= ticket.finishAfterMs) {
        send('finish');
        window.clearInterval(timer);
      }
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
      observer?.disconnect();
      HUMAN_INPUTS.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [postId, ticket, end]);
}
