import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ChristmasRecords } from '@widgets/christmas-records';
import { ChristmasSky } from '@widgets/christmas-sky';
import { GuestTerminal } from '@widgets/guest-terminal';
import { AuthDialog } from '@features/auth';
import { portfolio } from '@entities/portfolio';
import { SessionProvider } from '@entities/user';
import { VisitPresence } from '@entities/visit';
import { OPEN_GRAPH } from '@shared/config';
import { CHRISTMAS_SCRIPT } from '@shared/lib';
import '@shared/styles/tokens.css';
import '@shared/styles/base.css';
// 로그인 창(AuthDialog)이 피드 공용 스타일을 씀. 모든 화면 상단에 계정 칸이 있어서 여기서 불러옴
import '@shared/styles/community.css';

// 검색 노출은 페이지마다 정함. 회원 페이지와 잠긴 블로그 글은 그 페이지에서 noindex 를 붙임
// 주소(canonical, og:url)는 아래 단계로 그대로 물려 내려가면 안 되므로 여기 두지 않고 페이지마다 둠
export const metadata: Metadata = {
  metadataBase: new URL(portfolio.siteUrl),
  title: { default: '김가원 | Software Engineer', template: '%s | 김가원' },
  description: '국가 R&D 과제에서 서비스 API와 사용자 화면, AI 엔진 연동을 개발하는 Software Engineer 김가원의 포트폴리오',
  applicationName: '김가원',
  authors: [{ name: portfolio.name, url: portfolio.siteUrl }],
  openGraph: {
    ...OPEN_GRAPH,
    type: 'website',
    title: '김가원 | Software Engineer',
    description: 'AI 플랫폼의 화면부터 서버 연동까지 개발합니다.',
  },
  twitter: { card: 'summary_large_image' },
  // 네이버 서치어드바이저 사이트 소유 확인(계정 wongakimmn). 구글 서치 콘솔은 Cloudflare DNS 의 TXT 로 확인함
  verification: { other: { 'naver-site-verification': '20254bf18f96079a934c459db5132c2638870844' } },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// 저장해 둔 스탠드 상태를 그리기 전에 적용해 깜빡임을 막음 (features/theme-toggle 과 같은 'lamp' 값)
const LAMP_SCRIPT = `try{var l=JSON.parse(localStorage.getItem('lamp'));if(l==='off')document.documentElement.dataset.theme='dark';if(l==='on')document.documentElement.dataset.theme='light'}catch(e){}`;
const FONTS =
  'https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Nanum+Pen+Script&display=swap';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // 첫 스크립트들이 data-theme, data-xmas 를 미리 붙이므로 서버 HTML 과 달라도 경고하지 않음
    // 목차 이동은 부드럽게 스크롤하되(base.css), 페이지를 옮길 때는 Next 가 바로 맨 위로 보냄
    <html lang="ko" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LAMP_SCRIPT }} />
        {/* 크리스마스 시즌이면 html 에 data-xmas 를 미리 붙여 전구 줄 자리를 비움 (shared/lib/christmas-stage.ts) */}
        <script dangerouslySetInnerHTML={{ __html: CHRISTMAS_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* 한글 글꼴은 Google 이 글자 범위별로 잘라 내보내서 next/font 로 내려받지 않고 그대로 씀 */}
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <a className="skip" href="#main">
          본문 바로가기
        </a>
        {/* 로그인 상태는 여기서 한 번만 확인함. 페이지를 옮겨도 다시 받지 않아 상단 계정 칸이 깜빡이지 않음 */}
        <SessionProvider>
          {children}
          <AuthDialog />
        </SessionProvider>
        {/* 숨은 터미널은 페이지를 옮겨도 기록과 위치가 이어지도록 여기 하나만 둠 */}
        <GuestTerminal />
        {/* 관리실 접속 지역의 방문자 신호. 사람이 처음 움직였을 때 하루 한 번만 보냄 */}
        <VisitPresence />
        {/* 크리스마스 시즌(서울 12월 1일부터 25일)에 전구 줄, 눈, 산타 썰매. 당일처럼 미리 보려면 주소 뒤에 ?christmas=1 */}
        <ChristmasSky />
        {/* 같은 시즌에 왼쪽 아래 LP. 펼치면 Spotify 로 크리스마스 메들리. 여기 하나만 두어 페이지를 옮겨도 음악이 이어짐 */}
        <ChristmasRecords />
      </body>
    </html>
  );
}
