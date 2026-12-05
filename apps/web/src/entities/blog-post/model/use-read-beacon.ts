'use client';

import { useEffect } from 'react';
import { recordBlogView } from '../api/blog-posts';

/** 화면에 이만큼 보이고 나서야 읽었다고 알림. 열자마자 닫는 털기 도구와 미리보기는 여기까지 오지 않음 */
export const READ_AFTER_MS = 5_000;

/**
 * 글을 읽기 시작했다고 API 에 한 번 알림. readable 이 false(잠긴 글, 못 받은 글)면 아무것도 안 함
 * 탭이 숨으면 세던 시간을 멈추고 다시 보이면 처음부터 셈. 실패해도 읽는 데는 상관없어서 조용히 넘김
 */
export function useReadBeacon(postId: string, readable: boolean) {
  useEffect(() => {
    if (!readable) return;
    let timer: number | undefined;
    const start = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      timer = window.setTimeout(() => {
        document.removeEventListener('visibilitychange', start);
        recordBlogView(postId).catch(() => {});
      }, READ_AFTER_MS);
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, [postId, readable]);
}
