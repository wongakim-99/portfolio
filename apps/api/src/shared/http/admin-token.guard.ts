import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { Env } from '../../config/env.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * 서버 안쪽에서 온 요청인지 (loopback, Docker 사설망)
 * ADMIN_TOKEN 은 서버에서 curl 과 deploy.sh 가 127.0.0.1:8090 으로만 씀. 이때 api 가 보는 주소는 Docker 게이트웨이(172.x)
 * 인터넷에서 온 요청은 Caddy 와 trust proxy 가 맨 오른쪽 공인 주소를 req.ip 로 두므로 사설 주소로 꾸밀 수 없음 (e2e '방문자 주소' 테스트)
 * tailnet(100.64.0.0/10)은 넣지 않음. 토큰을 쓰는 곳이 서버 밖에 없음
 */
export function fromServerItself(raw: string | undefined): boolean {
  const ip = (raw ?? '').toLowerCase().replace(/^::ffff:/, '');
  if (ip === '::1' || /^f[cd]/.test(ip)) return true;
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return false;
  const [a, b] = parts as [number, number, number, number];
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

// Authorization: Bearer <ADMIN_TOKEN>. 길이가 달라도 비교 시간이 같도록 해시끼리 비교함
// 모든 권한을 주는 토큰이라 인터넷에서 온 요청이면 맞아도 받지 않음. 바깥에서는 맞혀 볼 수조차 없게 함 (2026-12-11 점검)
export function hasAdminToken(req: Request, expected: string): boolean {
  if (!fromServerItself(req.ip)) return false;
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return Boolean(token) && timingSafeEqual(digest(token), digest(expected));
}

@Injectable()
export class AdminTokenGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!hasAdminToken(req, this.config.get('ADMIN_TOKEN', { infer: true }))) throw new UnauthorizedException();
    return true;
  }
}
