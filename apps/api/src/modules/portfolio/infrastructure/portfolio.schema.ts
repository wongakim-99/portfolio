import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { PortfolioContent } from '../domain/portfolio.js';

// 포트폴리오 내용은 문서 한 개(key: 'main')에 통째로 둠. 응용 계층이 모양을 검사한 뒤에만 저장함
@Schema({ collection: 'portfolio_content', versionKey: false })
export class PortfolioDocument {
  @Prop({ type: String, required: true, unique: true })
  key: string;

  @Prop({ type: Object, required: true })
  content: PortfolioContent;

  @Prop({ type: Number, required: true })
  version: number;

  // 고친 사람의 회원 ID. 서버의 ADMIN_TOKEN 으로 고치면 'admin-token'
  @Prop({ type: String, required: true })
  updatedBy: string;

  @Prop({ type: Date, required: true })
  updatedAt: Date;
}

export const PortfolioSchema = SchemaFactory.createForClass(PortfolioDocument);
