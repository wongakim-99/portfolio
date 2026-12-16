import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/index.js';
import { PortfolioService } from './application/portfolio.service.js';
import { PortfolioRepository } from './domain/portfolio.js';
import { MongoPortfolioRepository } from './infrastructure/mongo-portfolio.repository.js';
import { PortfolioDocument, PortfolioSchema } from './infrastructure/portfolio.schema.js';
import { PortfolioController } from './presentation/portfolio.controller.js';

// 포트폴리오 영역: 포트폴리오 페이지 내용과 관리실 '포트폴리오' 칸 (/api/portfolio)
@Module({
  imports: [IdentityModule, MongooseModule.forFeature([{ name: PortfolioDocument.name, schema: PortfolioSchema }])],
  controllers: [PortfolioController],
  providers: [PortfolioService, { provide: PortfolioRepository, useClass: MongoPortfolioRepository }],
})
export class PortfolioModule {}
