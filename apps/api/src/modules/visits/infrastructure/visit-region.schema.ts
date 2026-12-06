import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { KEEP_REGION_DAYS } from '../domain/visit-region.js';

// 날짜, 나라, 시도별 방문 수. _id 는 '날짜:나라:시도'. 방문자를 알아볼 값은 넣지 않음
@Schema({ collection: 'visit_regions', versionKey: false })
export class VisitRegion {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: String, required: true })
  country: string;

  @Prop({ type: String, default: '' })
  region: string;

  @Prop({ type: Number, default: 0 })
  visits: number;

  /** 그 날 서울 0시. 지우는 기준 */
  @Prop({ type: Date, required: true })
  at: Date;
}

export const VisitRegionSchema = SchemaFactory.createForClass(VisitRegion);
VisitRegionSchema.index({ day: 1 });
VisitRegionSchema.index({ at: 1 }, { expireAfterSeconds: KEEP_REGION_DAYS * 86_400 });
