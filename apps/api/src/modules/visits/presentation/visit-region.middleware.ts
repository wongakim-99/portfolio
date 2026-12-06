import type { NextFunction, Request, Response } from 'express';
import { isBotAgent } from '../../guard/index.js';
import type { VisitRegionsService } from '../application/visit-regions.service.js';

/**
 * 방문자 지역에 셀 요청을 고름. 응답이 끝난 뒤 사람 브라우저가 이 사이트 화면에서 부른 정상 GET 만 넘김
 * - Sec-Fetch-Site: same-origin 은 브라우저가 붙이고 바꿀 수 없는 헤더라 curl 같은 스크립트와 털기 도구가 빠짐
 * - 없는 주소(404)와 막힌 주소(403)는 2xx, 3xx 가 아니라 빠짐
 */
export function visitRegionMiddleware(regions: VisitRegionsService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'GET' && req.get('sec-fetch-site') === 'same-origin') {
      res.on('finish', () => {
        if (res.statusCode < 400 && !isBotAgent(req.get('user-agent') ?? '')) regions.observe(req.ip ?? '');
      });
    }
    next();
  };
}
