// 홈과 블로그 글별 누적 방문 수. 같은 IP 는 브라우저와 상관없이, 며칠 뒤 다시 와도 쪽마다 평생 한 번만 셈
// IP 원문은 저장하지 않고 salt 섞은 해시만 남김 (shared/http/visitor-hash.ts)
export const HOME_PAGE = 'home';

export abstract class VisitRepository {
  /** 이 방문자를 처음 봤으면 true. 이미 센 방문자면 false */
  abstract markVisitor(page: string, ipHash: string): Promise<boolean>;
  abstract increment(page: string): Promise<number>;
  abstract total(page: string): Promise<number>;
  /** 여러 쪽의 누적 수. 아직 아무도 안 온 쪽은 빠짐 */
  abstract totals(pages: string[]): Promise<Map<string, number>>;
}
