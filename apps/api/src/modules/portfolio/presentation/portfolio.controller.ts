import { Body, Controller, Delete, Get, Header, HttpCode, Put, Req } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { jsonOnly } from '../../../shared/http/json-only.js';
import { assertSameOrigin } from '../../../shared/http/same-origin.js';
import { CurrentUser, RequirePermission } from '../../identity/index.js';
import { PortfolioService } from '../application/portfolio.service.js';
import { SavePortfolioDto } from './portfolio.dto.js';

// 포트폴리오 페이지 내용. 읽기는 누구나(페이지 서버, 숨은 터미널), 고치기는 관리실의 주인장만 (portfolio:write)
@Controller('portfolio')
export class PortfolioController {
  constructor(
    private readonly portfolio: PortfolioService,
    private readonly currentUser: CurrentUser,
  ) {}

  // 페이지 서버가 화면을 그릴 때마다 web 컨테이너 한 주소에서 부르므로 횟수 제한에서 뺌
  @Get()
  @SkipThrottle()
  @Header('Cache-Control', 'no-cache')
  current() {
    return this.portfolio.current();
  }

  @Get('admin')
  @SkipThrottle()
  @Header('Cache-Control', 'private, no-store')
  @RequirePermission('portfolio:write')
  editor() {
    return this.portfolio.forEditor();
  }

  @Put('admin')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @RequirePermission('portfolio:write')
  async save(@Body() dto: SavePortfolioDto, @Req() req: Request) {
    assertSameOrigin(req);
    jsonOnly(req);
    const user = await this.currentUser.find(req);
    return this.portfolio.save(dto.content, dto.version, user?.id ?? 'admin-token');
  }

  @Delete('admin')
  @HttpCode(204)
  @RequirePermission('portfolio:write')
  async reset(@Req() req: Request) {
    assertSameOrigin(req);
    await this.portfolio.reset();
  }
}
