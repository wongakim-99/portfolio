import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PortfolioRepository, readPortfolioContent, type StoredPortfolio } from '../domain/portfolio.js';

const view = (stored: StoredPortfolio | null) => ({
  content: stored?.content ?? null,
  updatedAt: stored?.updatedAt ?? null,
});

// 포트폴리오 페이지 내용. 고친 것이 없으면 content 가 null 이고, 화면이 코드에 둔 기본판을 보여 줌
@Injectable()
export class PortfolioService {
  constructor(private readonly portfolios: PortfolioRepository) {}

  /** 페이지와 PDF, 숨은 터미널이 읽음 */
  async current() {
    return view(await this.portfolios.find());
  }

  /** 관리실 편집기. 저장할 때 돌려보낼 판 번호를 같이 줌 */
  async forEditor() {
    const stored = await this.portfolios.find();
    return { ...view(stored), version: stored?.version ?? 0 };
  }

  async save(raw: unknown, version: number, updatedBy: string) {
    const read = readPortfolioContent(raw);
    if (!read.ok) throw new BadRequestException(read.message);
    const saved = await this.portfolios.save(read.content, version, updatedBy, new Date());
    if (!saved) throw new ConflictException('다른 곳에서 먼저 고쳤습니다. 다시 불러온 뒤 고쳐 주세요.');
    return { ...view(saved), version: saved.version };
  }

  /** 고친 내용을 지워 코드의 기본판으로 돌림 */
  reset(): Promise<void> {
    return this.portfolios.clear();
  }
}
