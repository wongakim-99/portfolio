import Link from 'next/link';
import type { ReactNode } from 'react';
import { routes } from '@shared/config';
import { ChristmasButton } from '@features/christmas-toggle';
import { TerminalButton } from '@features/open-terminal';
import { LampButton } from '@features/theme-toggle';
import { SantaHat } from './santa-hat';
import { SiteNav } from './site-nav';
import './site-header.css';

/** account 는 app 레이어가 넣는 계정 칸(로그인, 관리실, 내 페이지, 로그아웃). 위젯끼리는 서로 부르지 않아서 밖에서 받음 */
export function SiteHeader({ account }: { account?: ReactNode }) {
  return (
    <header className="topbar">
      <Link className="tape brand" href={routes.home}>
        <SantaHat />
        gawon-dev
      </Link>
      <SiteNav />
      {/* 좁은 화면(720px 이하)에서는 위 줄이 붐벼서 눈송이를 탭 줄 오른쪽 끝에 둠. 넓은 화면은 아래 도구 줄의 것만 보임 */}
      <ChristmasButton className="topbar-xmas" />
      {account}
      <div className="topbar-tools">
        {/* 크리스마스 시즌에만 보이는 장식 끄고 켜기 */}
        <ChristmasButton />
        <TerminalButton />
        <LampButton />
      </div>
    </header>
  );
}
