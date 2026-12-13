'use client';

import { useSyncExternalStore } from 'react';

// 크리스마스 장식을 켤지. 단계는 그리기 전 스크립트(christmas-stage.ts 의 CHRISTMAS_SCRIPT)가 html 의 data-xmas 로 정해 둠
const stage = () => document.documentElement.dataset.xmas;
const dayOn = () => stage() === 'day';
const seasonOn = () => stage() !== undefined;

// 날짜는 페이지를 연 동안 바뀌어도 다시 그리지 않음 (자정을 넘기면 새로고침 때 반영)
const subscribe = () => () => {};

// 서버에서 그린 첫 화면은 늘 꺼진 상태라, 브라우저가 붙은 뒤에 켜짐
/** 크리스마스 당일인지 (터미널 tree 특별판, 썰매 인사) */
export const useChristmas = () => useSyncExternalStore(subscribe, dayOn, () => false);
/** 크리스마스 시즌인지 (전구 줄, 눈, 썰매, 산타 모자). 당일도 포함 */
export const useChristmasSeason = () => useSyncExternalStore(subscribe, seasonOn, () => false);
