'use client';

import { useVisitPresence } from '../model/use-visit-presence';

/** 화면에 그리는 것 없이 방문자 신호만 붙임. 모든 페이지에서 돌도록 app/layout.tsx 에 한 번 둠 */
export function VisitPresence() {
  useVisitPresence();
  return null;
}
