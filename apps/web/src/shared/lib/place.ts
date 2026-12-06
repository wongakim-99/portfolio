// IP 위치(나라, 시도)의 모양과 한국어 이름. apps/api/src/modules/geo 의 응답 모양과 같음
// 관리실 '접속 지역'과 '이상 징후'가 같이 씀

export interface Place {
  /** ISO 3166-1 두 글자. 모르면 ZZ */
  country: string;
  /** 대한민국일 때만 시도 코드(KR-11). 그 밖이나 모르면 빈 글자 */
  region: string;
}

export type PlaceRange = 'today' | '7d' | '30d';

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

export interface GeoStatus {
  /** 서버가 위치 DB 를 읽어 찾을 수 있는지 */
  ready: boolean;
  /** 위치 DB 판을 만든 날. 없으면 null */
  builtAt: string | null;
}

export const KOREA = 'KR';
export const UNKNOWN_COUNTRY = 'ZZ';

const REGION_NAMES: Readonly<Record<string, string>> = {
  'KR-11': '서울', 'KR-26': '부산', 'KR-27': '대구', 'KR-28': '인천', 'KR-29': '광주', 'KR-30': '대전', 'KR-31': '울산', 'KR-41': '경기',
  'KR-42': '강원', 'KR-43': '충북', 'KR-44': '충남', 'KR-45': '전북', 'KR-46': '전남', 'KR-47': '경북', 'KR-48': '경남', 'KR-49': '제주',
  'KR-50': '세종', 'KR-ZZ': '시도 모름',
};

export const regionName = (code: string) => REGION_NAMES[code] ?? code;

let countryNames: Intl.DisplayNames | null | undefined;

/** 나라 코드를 한국어 이름으로. 모름(ZZ)은 '모름', 브라우저가 모르는 코드는 코드 그대로 */
export function countryName(code: string): string {
  if (code === UNKNOWN_COUNTRY) return '모름';
  if (countryNames === undefined) {
    try {
      countryNames = new Intl.DisplayNames(['ko'], { type: 'region' });
    } catch {
      countryNames = null;
    }
  }
  try {
    return countryNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

/** 이상 징후 주소 옆에 붙이는 짧은 이름. 국내는 시도, 해외는 나라 */
export const placeName = ({ country, region }: Place) => (country === KOREA && region ? regionName(region) : countryName(country));
