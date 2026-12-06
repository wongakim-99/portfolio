// IP 가 어느 나라, 어느 시도에서 왔는지. 관리실 '접속 지역'과 '이상 징후'가 씀
// 위치 DB(DB-IP Lite)는 서버 안의 파일로만 찾고 IP 를 바깥 서비스로 보내지 않음
// 해외는 나라까지만, 국내는 시도까지만 다룸. 도시 이름과 좌표는 읽더라도 버림

export const UNKNOWN_COUNTRY = 'ZZ';
export const KOREA = 'KR';

export interface IpPlace {
  /** ISO 3166-1 두 글자. 모르면 ZZ */
  country: string;
  /** 대한민국일 때만 시도 코드(ISO 3166-2, KR-11). 그 밖이나 모르면 빈 글자 */
  region: string;
}

export const UNKNOWN_PLACE: IpPlace = { country: UNKNOWN_COUNTRY, region: '' };

export interface GeoStatus {
  /** 위치 DB 를 읽어 찾을 수 있는지 */
  ready: boolean;
  /** 위치 DB 판을 만든 날(UTC). 없으면 null */
  builtAt: string | null;
}

export abstract class IpLocator {
  abstract status(): GeoStatus;
  /** 찾지 못하거나 위치 DB 가 없으면 UNKNOWN_PLACE */
  abstract locate(ip: string): IpPlace;
}

/**
 * 끝을 가린 주소(203.0.113.*, 2001:db8:1:*)를 그 대역의 첫 주소로 바꿈. 모양이 다르면 null
 * 봇 방어 기록은 IP 원문 없이 가린 주소만 남기므로 이걸로 찾음. 위치 DB 는 대역 단위라 나라, 시도는 그대로 맞음
 */
export function maskedNetwork(masked: string): string | null {
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\*$/.test(masked)) return masked.replace('*', '0');
  if (/^[\da-f:]+:\*$/i.test(masked)) return `${masked.slice(0, -2)}::`.replace(/:{3,}/g, '::');
  return null;
}

// 위치 DB 판마다 시도 표기가 달라(Gyeonggi-do, North Chungcheong, Jeonbuk 등) 어간으로 맞춤
const STEM_TO_REGION: Readonly<Record<string, string>> = {
  seoul: 'KR-11', busan: 'KR-26', daegu: 'KR-27', incheon: 'KR-28', gwangju: 'KR-29', daejeon: 'KR-30', ulsan: 'KR-31',
  gyeonggi: 'KR-41', gangwon: 'KR-42',
  chungcheongbuk: 'KR-43', northchungcheong: 'KR-43', chungbuk: 'KR-43',
  chungcheongnam: 'KR-44', southchungcheong: 'KR-44', chungnam: 'KR-44',
  jeollabuk: 'KR-45', northjeolla: 'KR-45', jeonbuk: 'KR-45',
  jeollanam: 'KR-46', southjeolla: 'KR-46', jeonnam: 'KR-46',
  gyeongsangbuk: 'KR-47', northgyeongsang: 'KR-47', gyeongbuk: 'KR-47',
  gyeongsangnam: 'KR-48', southgyeongsang: 'KR-48', gyeongnam: 'KR-48',
  jeju: 'KR-49', sejong: 'KR-50',
};
const REGION_SUFFIX = /(teukbyeoljachi|teukbyeol|gwangyeok|special|metropolitan|selfgoverning|autonomous)*(do|si|city|province|state)$/;

/** 위치 DB 의 영문 시도 이름을 코드로. 모르는 이름이면 빈 글자 */
export function koreaRegion(name: string | undefined): string {
  if (!name) return '';
  const stem = name.toLowerCase().replace(/[^a-z]/g, '').replace(REGION_SUFFIX, '');
  return STEM_TO_REGION[stem] ?? '';
}

/** 위치 DB 한 줄을 남길 값으로 줄임 */
export function toPlace(country: string | undefined, regionName: string | undefined): IpPlace {
  const code = country && /^[A-Z]{2}$/.test(country) ? country : UNKNOWN_COUNTRY;
  return { country: code, region: code === KOREA ? koreaRegion(regionName) : '' };
}

/** 관리실에서 고르는 기간. 오늘, 최근 7일, 최근 30일 (서울 날짜 기준) */
export const PLACE_RANGES = { today: 1, '7d': 7, '30d': 30 } as const;
export type PlaceRange = keyof typeof PLACE_RANGES;
export const toPlaceRange = (value: unknown): PlaceRange => (typeof value === 'string' && value in PLACE_RANGES ? (value as PlaceRange) : 'today');

export interface PlaceCount {
  /** 나라 코드(KR, US, ZZ) 또는 시도 코드(KR-11). 시도를 모르는 국내는 KR-ZZ */
  code: string;
  count: number;
}

export interface PlaceTally {
  total: number;
  korea: number;
  abroad: number;
  unknown: number;
  /** 많은 순. 대한민국과 모름(ZZ)도 들어 있음 */
  countries: PlaceCount[];
  /** 국내만, 많은 순 */
  regions: PlaceCount[];
}

const byCount = (a: PlaceCount, b: PlaceCount) => b.count - a.count || a.code.localeCompare(b.code);

/** 위치마다 센 수를 나라별, 시도별로 모음 */
export function tallyPlaces(rows: readonly { place: IpPlace; count: number }[]): PlaceTally {
  const countries = new Map<string, number>();
  const regions = new Map<string, number>();
  for (const { place, count } of rows) {
    countries.set(place.country, (countries.get(place.country) ?? 0) + count);
    if (place.country === KOREA) {
      const region = place.region || `${KOREA}-${UNKNOWN_COUNTRY}`;
      regions.set(region, (regions.get(region) ?? 0) + count);
    }
  }
  const total = [...countries.values()].reduce((sum, count) => sum + count, 0);
  const korea = countries.get(KOREA) ?? 0;
  const unknown = countries.get(UNKNOWN_COUNTRY) ?? 0;
  return {
    total,
    korea,
    abroad: total - korea - unknown,
    unknown,
    countries: [...countries].map(([code, count]) => ({ code, count })).sort(byCount),
    regions: [...regions].map(([code, count]) => ({ code, count })).sort(byCount),
  };
}
