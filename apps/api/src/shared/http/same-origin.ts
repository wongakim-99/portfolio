import { ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';

// 로그인 쿠키로 바뀌는 요청은 이 사이트에서 보낸 것만 받음
export function assertSameOrigin(req: Request): void {
  const origin = req.get('origin');
  if (origin) {
    // 운영에서는 Caddy 가 원래 Host 를 그대로 넘김. 로컬 개발에서는 Next dev 서버(:3001)가 /api 를 넘기며
    // Host 를 API 주소로 바꾸고 원래 주소는 X-Forwarded-Host 에 남기므로 개발에서만 그것도 봄
    const hosts = [req.get('host'), ...(process.env.NODE_ENV === 'production' ? [] : [req.get('x-forwarded-host')])];
    try {
      if (hosts.includes(new URL(origin).host)) return;
    } catch { /* invalid Origin */ }
    throw new ForbiddenException('이 페이지에서 다시 시도해 주세요.');
  }
  if (fromOtherSite(req)) throw new ForbiddenException('이 페이지에서 다시 시도해 주세요.');
}

/**
 * 브라우저가 다른 사이트의 페이지 안에서 보낸 요청 (Sec-Fetch-Site 가 cross-site, same-site)
 * 봇 방어는 이런 요청을 세지 않음. 남의 페이지에 <img src=".../wp-login.php"> 를 심어 그 페이지를 연 사람의 IP 를 막게 할 수 있어서 (2026-12-11 점검)
 * 털기 도구는 이 머리글을 보내지 않으므로 그쪽 차단에는 영향이 없음
 */
export function fromOtherSite(req: Request): boolean {
  const fetchSite = req.get('sec-fetch-site');
  return Boolean(fetchSite) && fetchSite !== 'same-origin' && fetchSite !== 'none';
}
