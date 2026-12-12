'use client';

import { useSyncExternalStore } from 'react';

// 크리스마스 당일(서울 12월 25일) 이벤트. 눈, 썰매, 로고 산타 모자, 터미널 tree 특별판이 이날만 켜짐
// 미리 보려면 주소 뒤에 ?christmas=1 을 붙임. 그 탭에서는 페이지를 옮겨도 켜져 있고 ?christmas=0 이면 꺼짐
const PREVIEW_KEY = 'gawon:christmas-preview';

/** 서울 기준 12월 25일인지 */
export function isChristmasDay(now = new Date()) {
  const seoul = new Date(now.getTime() + 9 * 3600_000);
  return seoul.getUTCMonth() === 11 && seoul.getUTCDate() === 25;
}

/** 브라우저에서 지금 크리스마스 장식을 켤지. 당일이거나 이 탭에서 미리보기를 켰으면 켬 */
function christmasOn() {
  try {
    const flag = new URLSearchParams(location.search).get('christmas');
    if (flag === '1') sessionStorage.setItem(PREVIEW_KEY, '1');
    if (flag === '0') sessionStorage.removeItem(PREVIEW_KEY);
    if (sessionStorage.getItem(PREVIEW_KEY) === '1') return true;
  } catch {
    // 저장소가 막힌 브라우저는 날짜로만 정함
  }
  return isChristmasDay();
}

// 날짜는 페이지를 연 동안 바뀌어도 다시 그리지 않음 (자정을 넘기면 새로고침 때 반영)
const subscribe = () => () => {};

/** 서버에서 그린 첫 화면은 늘 꺼진 상태라, 브라우저가 붙은 뒤에 켜짐 */
export const useChristmas = () => useSyncExternalStore(subscribe, christmasOn, () => false);
