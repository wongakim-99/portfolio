import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// npm 워크스페이스 루트. 의존성이 루트 node_modules 에 모여 있어서 빌드와 standalone 추적을 여기서 시작함
const workspaceRoot = fileURLToPath(new URL('../..', import.meta.url));
// 로컬 개발에서 /api 를 넘겨 줄 API 주소 (npm run dev 가 3000 에 띄움)
const devApiOrigin = process.env.API_ORIGIN ?? 'http://127.0.0.1:3000';

// 페이지의 Content-Security-Policy (2026-12-11 점검). 본문에 HTML 이 새어 들어가는 일이 생겨도 바깥 스크립트를 불러오거나
// 다른 곳으로 보내지 못하게 막는 마지막 울타리. 지금 쓰는 바깥 출처만 엶 (구글 글꼴, 유튜브 퍼가기, Cloudflare 방문 분석, 크리스마스 LP 의 Spotify 플레이어)
// Cloudflare 가 운영 페이지에 방문 분석 스크립트(static.cloudflareinsights.com)를 끼워 넣음. 로컬에는 없어서 배포 뒤에야 막힌 것을 봄 (2026-12-11)
// Cloudflare 는 이미 모든 응답을 중계하므로 그 스크립트 출처 하나를 열어도 늘어나는 위험은 거의 없음. 집계는 cloudflareinsights.com 으로 보냄
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next 가 페이지마다 넣는 인라인 부트스트랩과 스탠드 켜고 끄기 스크립트(app/layout.tsx) 때문에 'unsafe-inline' 이 필요함. 바깥 스크립트는 위 Cloudflare 것과 아래 Spotify 것만
  // Cloudflare 이메일 가리기 스크립트는 같은 출처(/cdn-cgi/scripts)라 'self' 로 됨
  // Spotify 공식 iFrame API(widgets/christmas-records)는 불러오는 스크립트 두 경로만 엶. 그 스크립트가 eval 로 묶여 나와서 'unsafe-eval' 도 필요함 (2026-12-13)
  // 이미 'unsafe-inline' 을 열어 둔 상태라 eval 로 늘어나는 위험은 작음. 방문자가 LP 를 펼치기 전에는 Spotify 스크립트를 불러오지 않음
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://open.spotify.com/embed/iframe-api/v1 https://embed-cdn.spotifycdn.com/_next/static/",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // 블로그 본문에 다른 사이트 사진 주소를 쓸 수 있어서 https 사진은 받음
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-src https://www.youtube-nocookie.com https://open.spotify.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  // 홈서버 web 컨테이너는 .next/standalone 의 server.js 만 실행함 (apps/web/Dockerfile)
  output: 'standalone',
  outputFileTracingRoot: workspaceRoot,
  // 블로그 글 미리보기 그림(card.png)과 포트폴리오 PDF 가 실행 중에 읽는 글꼴. import 하지 않는 파일이라 standalone 에 같이 넣으라고 알려 줌
  outputFileTracingIncludes: {
    '/blog/posts/*/card.png': ['./assets/fonts/IBMPlexSansKR-*.woff'],
    '/gawon-portfolio.pdf': ['./assets/fonts/IBMPlexSansKR-*.woff'],
  },
  // 포트폴리오 PDF 를 그리는 pdfkit 은 자기 패키지 폴더를 기준으로 파일을 찾아서 묶지 않고 node_modules 에서 그대로 불러옴
  serverExternalPackages: ['pdfkit'],
  turbopack: { root: workspaceRoot },
  poweredByHeader: false,
  // 운영에서는 앞단 Caddy 가 zstd, gzip 으로 압축함
  compress: false,
  reactStrictMode: true,
  devIndicators: false,
  // 글 제목, 설명 같은 메타데이터를 늘 <head> 에 넣고 보냄. 기본은 아는 봇에게만 그러는데 카카오톡 미리보기(kakaotalk-scrap) 같은 국내 봇이 목록에 없음
  // 메타데이터는 페이지가 어차피 기다리는 같은 API 응답(안쪽 망)이라 늦어지지 않음
  htmlLimitedBots: /.*/,
  // 로컬 개발 페이지를 127.0.0.1 로 열어도 개발 서버가 스크립트 요청을 막지 않게 함
  allowedDevOrigins: ['127.0.0.1'],
  async headers() {
    // 개발 서버는 HMR 이 eval 과 웹소켓을 써서 CSP 에 막히므로 운영 빌드에서만 붙임
    // API 응답은 Next 를 거치지 않아 여기 머리글이 붙지 않음. 사진 응답의 더 엄격한 CSP(default-src 'none')는 API 가 그대로 정함
    if (process.env.NODE_ENV !== 'production') return [];
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        // 이 사이트가 연 창과 다른 사이트 창이 window.opener 로 서로 닿지 못하게 함
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      ],
    }];
  },
  async redirects() {
    // 정적 페이지 시절 주소. 피드(community.html)는 쿼리를 보고 나눠야 해서 app/community.html/route.ts 가 맡음
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/portfolio.html', destination: '/portfolio', permanent: true },
    ];
  },
  async rewrites() {
    // 운영에서는 Caddy 가 /api 를 api 컨테이너로 바로 보내므로 Next 까지 오지 않음
    if (process.env.NODE_ENV === 'production') return [];
    return [{ source: '/api/:path*', destination: `${devApiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
