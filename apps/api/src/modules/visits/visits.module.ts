import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GeoModule } from '../geo/index.js';
import { IdentityModule } from '../identity/index.js';
import { VisitRegionsService } from './application/visit-regions.service.js';
import { VisitsService } from './application/visits.service.js';
import { VisitRegionRepository } from './domain/visit-region.js';
import { VisitRepository } from './domain/visit.js';
import { MongoVisitRegionRepository } from './infrastructure/mongo-visit-region.repository.js';
import { MongoVisitRepository } from './infrastructure/mongo-visit.repository.js';
import { ViewCounter, ViewCounterSchema } from './infrastructure/view-counter.schema.js';
import { ViewVisitor, ViewVisitorSchema } from './infrastructure/view-visitor.schema.js';
import { VisitRegion, VisitRegionSchema } from './infrastructure/visit-region.schema.js';
import { VisitRegionsController } from './presentation/visit-regions.controller.js';
import { VisitsController } from './presentation/visits.controller.js';

// 방문 수 영역: 홈의 누적 방문 수 (/api/views)와 관리실 '접속 지역'의 방문자 지역 (/api/community/admin/visit-regions)
@Module({
  imports: [
    IdentityModule,
    GeoModule,
    MongooseModule.forFeature([
      { name: ViewCounter.name, schema: ViewCounterSchema },
      { name: ViewVisitor.name, schema: ViewVisitorSchema },
      { name: VisitRegion.name, schema: VisitRegionSchema },
    ]),
  ],
  controllers: [VisitsController, VisitRegionsController],
  providers: [
    VisitsService,
    VisitRegionsService,
    { provide: VisitRepository, useClass: MongoVisitRepository },
    { provide: VisitRegionRepository, useClass: MongoVisitRegionRepository },
  ],
  exports: [VisitRegionsService],
})
export class VisitsModule {}
