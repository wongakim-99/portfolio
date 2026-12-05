// 서버(페이지 렌더, 사이트맵, RSS)가 API 를 부를 때. 브라우저처럼 같은 주소 /api 를 쓸 수 없어 API 컨테이너로 바로 감
// 로그인 쿠키를 넘기지 않으므로 로그인 안 한 손님, 곧 검색 로봇이 보는 모양 그대로 받음
// 운영은 docker-compose 의 API_ORIGIN(http://api:3000), 로컬은 npm run dev 가 띄운 API

const API_ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:3000';
const TIMEOUT_MS = 3000;

/** status 0 은 API 에 닿지 못함 (꺼짐, 시간 초과) */
export type ServerResult<T> = { ok: true; data: T } | { ok: false; status: number };

export async function serverGet<T>(path: string): Promise<ServerResult<T>> {
  try {
    const response = await fetch(`${API_ORIGIN}/api${path}`, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false, status: 0 };
  }
}
