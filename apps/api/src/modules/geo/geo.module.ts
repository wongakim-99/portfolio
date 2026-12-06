import { Module } from '@nestjs/common';
import { IpLocator } from './domain/ip-place.js';
import { MmdbIpLocator } from './infrastructure/mmdb-ip-locator.js';

// IP 위치 영역: 나라, 시도 찾기. 봇 방어(털기 주소 위치)와 방문 수(방문자 지역)가 씀
// 위치 DB 를 한 번만 메모리에 올리도록 이 모듈 하나가 들고 있고, 쓰는 쪽은 이 모듈을 import 함
@Module({
  providers: [{ provide: IpLocator, useClass: MmdbIpLocator }],
  exports: [IpLocator],
})
export class GeoModule {}
