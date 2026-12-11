import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { NextFunction, Request, Response } from 'express';
import type { Connection } from 'mongoose';
import { performance } from 'node:perf_hooks';
import { visitorHash } from '../../http/visitor-hash.js';

export type TelemetryKind = 'http' | 'db' | 'storage';
export interface TelemetryEvent { seq: number; at: number; kind: TelemetryKind; label: string; status: number; ms: number }

const KEEP_EVENTS = 400;
const VISITOR_WINDOW_MS = 5 * 60_000;
/** 5분 안 방문자 수가 이보다 많아질 일은 없음. 넘치면 가장 오래전에 본 것부터 버림 */
const MAX_VISITORS = 5_000;
// 배포 헬스체크와 관리실이 2초마다 부르는 토폴로지 요청은 화면을 어지럽혀서 세지 않음
const QUIET_PATHS = new Set(['/api/health', '/api/community/admin/topology', '/api/community/admin/performance']);
const QUIET_COMMANDS = new Set(['ping', 'hello', 'isMaster', 'endSessions', 'buildInfo']);

// 관리실 토폴로지에 흘려보낼 최근 요청, DB 명령, 사진 저장소 작업. 메모리에 최근 것만 두고 재시작하면 비움
// 경로는 :id 같은 라우트 모양으로만 남기고, 방문자는 salt 섞은 해시로만 셈
@Injectable()
export class TelemetryService implements OnModuleInit {
  private seq = 0;
  private events: TelemetryEvent[] = [];
  private readonly visitors = new Map<string, number>();
  private readonly listeners = new Set<(event: TelemetryEvent) => void>();

  constructor(@InjectConnection() private readonly connection: Connection) {}

  onModuleInit(): void {
    const client = this.connection.getClient();
    client.on('commandSucceeded', (event) => this.dbEvent(event.commandName, event.duration, 200));
    client.on('commandFailed', (event) => this.dbEvent(event.commandName, event.duration, 500));
  }

  private dbEvent(command: string, ms: number, status: number): void {
    if (!QUIET_COMMANDS.has(command)) this.record('db', command, ms, status);
  }

  record(kind: TelemetryKind, label: string, ms: number, status = 200): void {
    const event = { seq: ++this.seq, at: Date.now(), kind, label, status, ms: Math.round(ms) };
    this.events.push(event);
    if (this.events.length > KEEP_EVENTS) this.events.splice(0, this.events.length - KEEP_EVENTS);
    for (const listener of this.listeners) listener(event);
  }

  /** 기록이 생길 때마다 부름. 서버 상태의 1분 집계가 최근 400건 밖의 요청까지 세려고 씀. 돌려받은 함수로 끊음 */
  listen(listener: (event: TelemetryEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  middleware(salt: string) {
    return (req: Request, res: Response, next: NextFunction): void => {
      if (QUIET_PATHS.has(req.path)) return next();
      const started = performance.now();
      res.on('finish', () => {
        // 맞는 라우트가 없으면 Nest 의 '*path' 같은 예비 경로에 잡히므로 한데 묶어 보여 줌
        const path = req.route?.path === undefined ? '' : String(req.route.path);
        const route = path && !path.includes('*') ? `${req.baseUrl}${path}` : '(없는 경로)';
        this.record('http', `${req.method} ${route}`, performance.now() - started, res.statusCode);
        this.seen(visitorHash(req, salt));
      });
      next();
    };
  }

  get cursor(): number {
    return this.seq;
  }

  since(cursor?: number): TelemetryEvent[] {
    const fresh = cursor === undefined ? this.events : this.events.filter((event) => event.seq > cursor);
    return fresh.slice(-150);
  }

  perMinute(kind: TelemetryKind): number {
    const from = Date.now() - 60_000;
    return this.events.filter((event) => event.kind === kind && event.at >= from).length;
  }

  averageMs(kind: TelemetryKind): number | null {
    const from = Date.now() - 60_000;
    const recent = this.events.filter((event) => event.kind === kind && event.at >= from);
    return recent.length ? Math.round(recent.reduce((sum, event) => sum + event.ms, 0) / recent.length) : null;
  }

  /**
   * 방문자 하나를 지금 본 것으로 둠. 지웠다 다시 넣어 Map 순서를 '마지막으로 본 순'으로 유지함
   * 관리실을 열 때만 비우던 것을, 쌓이면 여기서도 비움. User-Agent 를 바꿔 가며 보내면 끝없이 늘어 메모리를 채울 수 있었음 (2026-12-11 점검)
   */
  private seen(visitor: string): void {
    const now = Date.now();
    this.visitors.delete(visitor);
    this.visitors.set(visitor, now);
    if (this.visitors.size <= MAX_VISITORS) return;
    this.dropOldVisitors(now);
    for (const key of this.visitors.keys()) {
      if (this.visitors.size <= MAX_VISITORS) break;
      this.visitors.delete(key);
    }
  }

  private dropOldVisitors(now: number): void {
    const from = now - VISITOR_WINDOW_MS;
    for (const [visitor, seen] of this.visitors) {
      // 마지막으로 본 순이라 처음 만난 최근 방문자 뒤로는 모두 최근임
      if (seen >= from) break;
      this.visitors.delete(visitor);
    }
  }

  activeVisitors(): number {
    this.dropOldVisitors(Date.now());
    return this.visitors.size;
  }
}
