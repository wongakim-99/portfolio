'use client';

import { useSyncExternalStore } from 'react';
import { DECOR_KEY } from './christmas-stage';
import { writeStore } from './storage';

// 크리스마스 장식을 켤지. 단계는 그리기 전 스크립트(christmas-stage.ts 의 CHRISTMAS_SCRIPT)가 html 의 data-xmas 로 정해 둠
// 방문자가 장식을 끄고 켜면 html 의 data-xmas-decor 를 바꾸고, 화면은 그 속성이 바뀌는 것을 보고 바로 다시 그림
const root = () => document.documentElement;
const stage = () => root().dataset.xmas;
const dayOn = () => stage() === 'day';
const seasonOn = () => stage() !== undefined;
const decorOn = () => seasonOn() && root().dataset.xmasDecor !== 'off';

function subscribe(listener: () => void) {
  const watch = new MutationObserver(listener);
  watch.observe(root(), { attributes: true, attributeFilter: ['data-xmas', 'data-xmas-decor'] });
  // 다른 탭에서 끄고 켠 것도 이 탭에 맞춤
  const storage = (event: StorageEvent) => {
    if (event.key === null || event.key === DECOR_KEY) applyDecor(event.newValue !== '"off"');
  };
  window.addEventListener('storage', storage);
  return () => {
    watch.disconnect();
    window.removeEventListener('storage', storage);
  };
}

function applyDecor(on: boolean) {
  if (on) delete root().dataset.xmasDecor;
  else root().dataset.xmasDecor = 'off';
}

/** 장식을 켜거나 끄고 이 브라우저에 남김 */
export function setChristmasDecor(on: boolean) {
  writeStore(DECOR_KEY, on ? null : 'off');
  applyDecor(on);
}

// 서버에서 그린 첫 화면은 늘 꺼진 상태라, 브라우저가 붙은 뒤에 켜짐
/** 크리스마스 당일인지 (터미널 tree 특별판, 썰매 인사). 장식을 꺼도 그대로 */
export const useChristmas = () => useSyncExternalStore(subscribe, dayOn, () => false);
/** 크리스마스 시즌인지. 당일도 포함하고, 장식을 꺼도 그대로 (터미널 첫인사, 장식 끄고 켜는 단추) */
export const useChristmasSeason = () => useSyncExternalStore(subscribe, seasonOn, () => false);
/** 장식(전구 줄, 눈, 썰매, 산타 모자, LP)을 보일지. 시즌이고 방문자가 끄지 않았을 때 */
export const useChristmasDecor = () => useSyncExternalStore(subscribe, decorOn, () => false);
