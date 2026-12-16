import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { isDuplicateKey } from '../../../shared/infrastructure/mongo.js';
import { PortfolioRepository, type PortfolioContent, type StoredPortfolio } from '../domain/portfolio.js';
import { PortfolioDocument } from './portfolio.schema.js';

const KEY = 'main';

@Injectable()
export class MongoPortfolioRepository extends PortfolioRepository {
  constructor(@InjectModel(PortfolioDocument.name) private readonly portfolios: Model<PortfolioDocument>) {
    super();
  }

  async find(): Promise<StoredPortfolio | null> {
    const row = await this.portfolios.findOne({ key: KEY }).lean();
    return row && { content: row.content, version: row.version, updatedAt: row.updatedAt };
  }

  async save(content: PortfolioContent, expectedVersion: number, updatedBy: string, at: Date): Promise<StoredPortfolio | null> {
    try {
      // 아직 문서가 없을 때(0)만 새로 만듦. 그새 누가 먼저 만들었으면 key 유일 인덱스에 걸려 null
      const row = await this.portfolios.findOneAndUpdate(
        { key: KEY, version: expectedVersion },
        { $set: { content, updatedBy, updatedAt: at }, $inc: { version: 1 } },
        { upsert: expectedVersion === 0, returnDocument: 'after' },
      ).lean();
      return row && { content: row.content, version: row.version, updatedAt: row.updatedAt };
    } catch (error) {
      if (isDuplicateKey(error)) return null;
      throw error;
    }
  }

  async clear(): Promise<void> {
    await this.portfolios.deleteOne({ key: KEY });
  }
}
