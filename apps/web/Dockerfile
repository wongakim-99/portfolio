# 포트폴리오 페이지(Next.js) 이미지. 저장소 루트를 빌드 컨텍스트로 씀 (deploy/deploy.sh 참고)
# 포트폴리오 PDF 는 요청 때 web 이 그림 (app/gawon-portfolio.pdf/route.ts). 글꼴과 pdfkit 은 standalone 추적으로 같이 들어감
FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# 페이지 워크스페이스의 의존성만 받음. 설치 스크립트는 막음
RUN npm ci -w apps/web --ignore-scripts --no-audit --no-fund
COPY apps/web apps/web
RUN npm run build -w apps/web

# 실행 이미지에는 next build 가 추려 둔 standalone 서버와 정적 파일만 넣음
FROM node:24-alpine
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3001 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public
USER node
EXPOSE 3001
# 홈(/)은 요청 때 API 에서 포트폴리오 내용을 받아 그리므로, 10초마다 부르는 헬스체크가 API 상태에 묶이거나 관리실 요청 집계에 섞이지 않게
# API 를 부르지 않는 정적 경로(robots.txt)로 Next 서버가 떠 있는지만 봄. 페이지와 PDF 는 deploy.sh 가 Caddy 를 거쳐 따로 확인함
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3001/robots.txt').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/web/server.js"]
