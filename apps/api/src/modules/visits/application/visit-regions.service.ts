import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { createHmac, randomBytes } from 'node:crypto';
import { recentSeoulDays, seoulDay } from '../../../shared/domain/seoul-day.js';
import { IpLocator, PLACE_RANGES, tallyPlaces, type PlaceRange } from '../../geo/index.js';
import { isExempt } from '../../guard/index.js';
import { MAX_DAILY_VISITORS, VisitRegionRepository, type RegionVisits } from '../domain/visit-region.js';

const FLUSH_MS = 30_000;

/**
 * 방문자 지역. 화면에서 사람이 처음 움직였을 때 오는 신호(POST /api/views/presence)를 하루에 한 번씩 나라, 시도별로 셈
 * 페이지를 여는 것만으로는 세지 않음. 자바스크립트까지 실행하는 헤드리스 봇도 손은 거의 움직이지 않아서 빠짐
 * 30초마다 모아서 저장하고, 재시작이나 저장 실패로 몇 건 잃는 것은 받아들임
 */
@Injectable()
export class VisitRegionsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(VisitRegionsService.name);
  private day = '';
  private secret = randomBytes(32);
  private seen = new Set<string>();
  private pending = new Map<string, RegionVisits>();
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly regions: VisitRegionRepository,
    private readonly locator: IpLocator,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.flush(), FLUSH_MS);
    this.timer.unref();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    await this.flush();
  }

  /** 방문 하나. 같은 날 같은 IP 는 해시 비교만 하고 위치 DB 를 다시 찾지 않음. 집, tailnet, 서버 안쪽 주소는 세지 않음 */
  observe(ip: string, now = Date.now()): void {
    if (!ip || isExempt(ip) || !this.locator.status().ready) return;
    const day = seoulDay(now);
    // 날이 바뀌면 비밀값과 본 사람 표를 같이 버려 어제 방문과 이어 볼 수 없게 함 (재시작한 날은 조금 더 세질 수 있음)
    if (day !== this.day) {
      this.day = day;
      this.secret = randomBytes(32);
      this.seen = new Set();
    }
    const visitor = createHmac('sha256', this.secret).update(ip).digest('base64url');
    if (this.seen.has(visitor) || this.seen.size >= MAX_DAILY_VISITORS) return;
    this.seen.add(visitor);
    const { country, region } = this.locator.locate(ip);
    const key = `${day}:${country}:${region}`;
    const row = this.pending.get(key);
    if (row) row.visits++;
    else this.pending.set(key, { day, country, region, visits: 1 });
  }

  /** 관리실 '접속 지역'의 방문자. 아직 저장 전인 방문까지 넣어 보여 줌 */
  async summary(range: PlaceRange, now = Date.now()) {
    await this.flush();
    const days = recentSeoulDays(now, PLACE_RANGES[range]);
    const rows = await this.regions.since(days[0]!);
    return {
      range,
      from: days[0]!,
      to: days.at(-1)!,
      geo: this.locator.status(),
      visits: tallyPlaces(rows.map(({ country, region, visits }) => ({ place: { country, region }, count: visits }))),
    };
  }

  /** 실패한 묶음은 다시 넣지 않음. DB 가 멈춰도 메모리가 쌓이지 않게 함 */
  private async flush(): Promise<void> {
    if (!this.pending.size) return;
    const rows = [...this.pending.values()];
    this.pending = new Map();
    try {
      await this.regions.add(rows);
    } catch (error) {
      this.logger.warn(`방문자 지역을 남기지 못함 (${rows.length}줄): ${String(error)}`);
    }
  }
}
