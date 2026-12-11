import { Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../../../config/env.js';
import { jsonOnly } from '../../../shared/http/json-only.js';
import { assertSameOrigin } from '../../../shared/http/same-origin.js';
import { ipHash } from '../../../shared/http/visitor-hash.js';
import { isBotAgent } from '../../guard/index.js';
import { VisitRegionsService } from '../application/visit-regions.service.js';
import { VisitsService } from '../application/visits.service.js';
import { HOME_PAGE } from '../domain/visit.js';

@Controller('views')
export class VisitsController {
  constructor(
    private readonly visits: VisitsService,
    private readonly regions: VisitRegionsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  async total() {
    return { total: await this.visits.total(HOME_PAGE) };
  }

  @Post()
  @HttpCode(200)
  async hit(@Req() req: Request) {
    // 다른 사이트 페이지가 방문자 브라우저를 시켜 수를 부풀리지 못하게 이 사이트에서 보낸 요청만 셈
    assertSameOrigin(req);
    // 같은 IP 는 브라우저가 달라도, 며칠 뒤 다시 와도 한 번만 셈. 봇이라고 밝힌 User-Agent 는 세지 않음
    if (isBotAgent(req.get('user-agent') ?? '')) return { total: await this.visits.total(HOME_PAGE) };
    return { total: await this.visits.hit(HOME_PAGE, ipHash(req, this.config.get('HASH_SALT', { infer: true }))) };
  }

  // 방문자 지역. 화면에서 사람이 처음 움직였을 때(스크롤, 터치, 마우스, 키) 브라우저가 하루 한 번 보냄 (entities/visit 의 VisitPresence)
  // 같은 날 같은 주소는 서비스가 한 번만 셈. 봇이라고 밝힌 User-Agent 는 받기만 하고 세지 않음
  @Post('presence')
  @HttpCode(204)
  presence(@Req() req: Request) {
    assertSameOrigin(req);
    jsonOnly(req);
    if (!isBotAgent(req.get('user-agent') ?? '')) this.regions.observe(req.ip ?? '');
  }
}
