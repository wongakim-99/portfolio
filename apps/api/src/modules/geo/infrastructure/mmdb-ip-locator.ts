import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { Reader, type CityResponse } from 'mmdb-lib';
import { IpLocator, toPlace, UNKNOWN_PLACE, type GeoStatus, type IpPlace } from '../domain/ip-place.js';

/**
 * DB-IP Lite(도시판, mmdb) 파일에서 찾음. 운영은 deploy.sh 가 받아 둔 파일을 읽기 전용으로 붙임 (docker-compose 의 IP_GEO_DB_PATH)
 * 파일이 없거나 깨졌으면 위치만 '모름'이 되고 서버 기동과 요청은 그대로 돎. 파일(약 125MB)은 뜰 때 메모리에 올림
 */
@Injectable()
export class MmdbIpLocator extends IpLocator implements OnModuleInit {
  private readonly logger = new Logger('IpLocator');
  private reader: Reader<CityResponse> | null = null;
  private builtAt: string | null = null;

  onModuleInit(): void {
    // 큰 파일을 읽는 동안 서버 기동을 붙잡지 않음
    void this.load(process.env.IP_GEO_DB_PATH);
  }

  async load(path: string | undefined): Promise<void> {
    if (!path) return;
    try {
      const reader = new Reader<CityResponse>(await readFile(path));
      this.reader = reader;
      this.builtAt = new Date(reader.metadata.buildEpoch).toISOString();
      this.logger.log(`위치 DB 읽음 (${this.builtAt.slice(0, 10)} 판)`);
    } catch (error) {
      this.reader = null;
      this.logger.warn(`위치 DB 를 읽지 못함: ${String(error)}`);
    }
  }

  status(): GeoStatus {
    return { ready: this.reader !== null, builtAt: this.builtAt };
  }

  locate(ip: string): IpPlace {
    if (!this.reader || !ip) return UNKNOWN_PLACE;
    try {
      const record = this.reader.get(ip);
      return toPlace(record?.country?.iso_code, record?.subdivisions?.[0]?.names?.en);
    } catch {
      return UNKNOWN_PLACE;
    }
  }
}
