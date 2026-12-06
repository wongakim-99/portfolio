'use client';

import { useEffect } from 'react';
import { postJson } from '@shared/api';
import { readStore, writeStore } from '@shared/lib';

// 사람이 움직였다는 신호. 페이지만 열고 손을 안 움직이는 헤드리스 봇과 링크 미리보기는 이런 입력을 거의 만들지 않음 (블로그 조회수와 같은 목록)
const HUMAN_INPUTS = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown'] as const;
const STORE_KEY = 'presence-day';

const seoulToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });

/**
 * 관리실 '접속 지역'의 방문자 신호. 화면이 보이는 동안 사람이 처음 움직이면 하루 한 번 API 에 알림
 * 같은 날 다시 온 사람은 이 브라우저에서 보내지 않고, 보내더라도 서버가 같은 날 같은 주소는 한 번만 셈
 * 자동화 브라우저(navigator.webdriver)는 보내지 않음
 */
export function useVisitPresence() {
  useEffect(() => {
    if (navigator.webdriver || readStore<string>(STORE_KEY) === seoulToday()) return;
    const stop = () => HUMAN_INPUTS.forEach((name) => window.removeEventListener(name, sense));
    function sense() {
      if (document.visibilityState !== 'visible') return;
      stop();
      writeStore(STORE_KEY, seoulToday());
      postJson('/views/presence', {}).catch(() => {});
    }
    HUMAN_INPUTS.forEach((name) => window.addEventListener(name, sense, { passive: true }));
    return stop;
  }, []);
}
