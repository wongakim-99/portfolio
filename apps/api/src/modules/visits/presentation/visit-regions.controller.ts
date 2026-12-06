import { Controller, Get, Header, Query } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { toPlaceRange } from '../../geo/index.js';
import { RequirePermission } from '../../identity/index.js';
import { VisitRegionsService } from '../application/visit-regions.service.js';

// 관리실 '접속 지역'의 방문자. ?range=today|7d|30d
@Controller('community/admin/visit-regions')
export class VisitRegionsController {
  constructor(private readonly regions: VisitRegionsService) {}

  @Get()
  @SkipThrottle()
  @Header('Cache-Control', 'private, no-store')
  @RequirePermission('server:read')
  summary(@Query('range') range?: unknown) {
    return this.regions.summary(toPlaceRange(range));
  }
}
