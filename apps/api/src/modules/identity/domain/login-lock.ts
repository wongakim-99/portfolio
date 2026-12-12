// 같은 계정에 대한 로그인 실패를 IP 와 상관없이 셈. IP 당 제한(auth.controller 의 15분 15회)은 주소를 바꿔 가며 맞추면 소용이 없음
// 15분 안에 10번 틀리면 그 계정의 로그인을 15분 막음. 맞는 비밀번호여도 막음 (아니면 잠금이 의미 없음)
// 이미 열린 세션은 그대로라 주인장이 잠겨도 쓰던 창은 계속 씀. 노트북 API 한 대라 메모리에 둠 (배포하면 비워짐)
// 재설정 메일로 비밀번호를 새로 정하면 잠금도 풂 (application/auth.service.ts 의 resetPassword)
export const LOGIN_FAIL_LIMIT = 10;
export const LOGIN_FAIL_WINDOW_MS = 15 * 60_000;
export const LOGIN_LOCK_MS = 15 * 60_000;
/** 기록이 이만큼 쌓이면 지난 것을 비우고, 그래도 넘치면 오래된 것부터 버림 (주소를 바꿔 가며 기억을 채우지 못하게) */
const MAX_KEYS = 10_000;

interface Attempts {
  firstAt: number;
  count: number;
  lockedUntil: number;
}

export class LoginLock {
  private readonly attempts = new Map<string, Attempts>();

  /** 잠겨 있으면 풀리는 시각(ms), 아니면 null */
  lockedUntil(key: string, now: number): number | null {
    const entry = this.attempts.get(key);
    return entry && entry.lockedUntil > now ? entry.lockedUntil : null;
  }

  fail(key: string, now: number): void {
    const entry = this.attempts.get(key);
    if (!entry || now - entry.firstAt > LOGIN_FAIL_WINDOW_MS) {
      this.attempts.delete(key);
      this.prune(now);
      this.attempts.set(key, { firstAt: now, count: 1, lockedUntil: 0 });
      return;
    }
    entry.count += 1;
    if (entry.count >= LOGIN_FAIL_LIMIT) entry.lockedUntil = now + LOGIN_LOCK_MS;
  }

  succeed(key: string): void {
    this.attempts.delete(key);
  }

  private prune(now: number): void {
    if (this.attempts.size < MAX_KEYS) return;
    for (const [key, entry] of this.attempts) {
      if (now - entry.firstAt > LOGIN_FAIL_WINDOW_MS && entry.lockedUntil <= now) this.attempts.delete(key);
    }
    // Map 은 넣은 순서대로 돌므로 앞쪽이 가장 오래된 기록
    for (const key of this.attempts.keys()) {
      if (this.attempts.size < MAX_KEYS) break;
      this.attempts.delete(key);
    }
  }
}
