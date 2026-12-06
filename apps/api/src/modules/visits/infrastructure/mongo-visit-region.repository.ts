import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { seoulDayStart } from '../../../shared/domain/seoul-day.js';
import { VisitRegionRepository, type RegionVisits } from '../domain/visit-region.js';
import { VisitRegion } from './visit-region.schema.js';

@Injectable()
export class MongoVisitRegionRepository extends VisitRegionRepository {
  constructor(@InjectModel(VisitRegion.name) private readonly model: Model<VisitRegion>) {
    super();
  }

  async add(rows: readonly RegionVisits[]): Promise<void> {
    if (!rows.length) return;
    await this.model.bulkWrite(rows.map(({ day, country, region, visits }) => ({
      updateOne: {
        filter: { _id: `${day}:${country}:${region}` },
        update: { $inc: { visits }, $setOnInsert: { day, country, region, at: seoulDayStart(day) } },
        upsert: true,
      },
    })), { ordered: false });
  }

  async since(day: string): Promise<RegionVisits[]> {
    const rows = await this.model.find({ day: { $gte: day } }, { _id: 0, day: 1, country: 1, region: 1, visits: 1 }).lean();
    return rows.map(({ day: rowDay, country, region, visits }) => ({ day: rowDay, country, region, visits }));
  }
}
