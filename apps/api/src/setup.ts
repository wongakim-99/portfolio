import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Env } from './config/env.js';
import { GuardService, guardMiddleware } from './modules/guard/index.js';
import { VisitRegionsService, visitRegionMiddleware } from './modules/visits/index.js';
import { TelemetryService } from './shared/infrastructure/telemetry/telemetry.service.js';

// main.ts 와 e2e 테스트가 같은 설정을 쓰도록 한곳에 모음
export function configureApp(app: NestExpressApplication): void {
  // 요청은 tailscaled(호스트) → Caddy 컨테이너 → API 컨테이너 순서로 들어옴
  // Caddy 는 Docker 사설망 주소로 보이므로 loopback 과 사설 대역이 붙인 X-Forwarded-For 만 믿음
  app.set('trust proxy', ['loopback', 'uniquelocal']);
  app.setGlobalPrefix('api');
  app.use(app.get(TelemetryService).middleware(app.get(ConfigService<Env, true>).get('HASH_SALT', { infer: true })));
  // 봇 방어: 막힌 IP 는 라우팅 전에 돌려보내고, 429 와 로그인 실패를 셈. 구성도에서도 403 으로 보이게 Telemetry 뒤에 둠
  app.use(guardMiddleware(app.get(GuardService)));
  // 방문자 지역: 막힌 주소는 위에서 끝나므로 여기까지 온 브라우저 요청만 하루 한 번 나라, 시도별로 셈
  app.use(visitRegionMiddleware(app.get(VisitRegionsService)));
  // 프로필 사진과 블로그 사진은 파일을 본문 그대로 받음. 형식은 API 가 파일 내용으로 다시 확인함
  // 한도는 큰 쪽(블로그 사진 5MB)에 맞추고, 프로필 사진은 서비스에서 1MB 로 다시 막음
  app.useBodyParser('raw', { type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}
