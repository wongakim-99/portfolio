// 포트폴리오 페이지 내용. 주인장이 관리실 '포트폴리오' 칸에서 고침
// 저장된 것이 없으면 화면이 코드에 둔 기본판(apps/web/src/entities/portfolio/model/content.ts)을 보여 줌
// 모양은 화면의 PortfolioContent 와 같음. 이름, 연락처, 사이트 주소는 메타데이터에 묶여 있어 여기서 고치지 않음

/** 한 줄 글. 문자열 사이에 형광펜(mark)이나 손글씨 메모(pen)를 섞을 수 있음 */
export type RichPart = string | { mark: string } | { pen: string };
export type RichText = string | RichPart[];

export interface PortfolioEntry {
  title: string;
  period: string;
  live?: boolean;
  award?: string;
  role?: string;
  desc?: string;
  points: RichText[];
  stack: string[];
  link?: string;
}

export interface PortfolioContent {
  lead: string;
  about: { label: string; text: string }[];
  work: PortfolioEntry[];
  projects: PortfolioEntry[];
  skills: { label: string; items: string[] }[];
  history: { when: string; what: string; note?: string }[];
}

export interface StoredPortfolio {
  content: PortfolioContent;
  /** 저장할 때마다 1씩 늚. 두 창에서 고칠 때 늦게 저장한 쪽이 앞의 것을 덮지 않게 함 */
  version: number;
  updatedAt: Date;
}

// 칸마다 글자 수와 개수 한도. 화면(apps/web/src/entities/portfolio/model/limits.ts)도 같은 값을 씀
// 전체 글자 수는 JSON 본문 한도(100KB)에 한글로 채워도 넉넉히 들어가게 잡음
export const PORTFOLIO_LIMITS = {
  lead: 120,
  about: { max: 6, label: 20, text: 600 },
  work: 6,
  projects: 12,
  entry: { title: 80, period: 40, award: 60, role: 100, desc: 400, points: 16, point: 400, parts: 12, stack: 30, tech: 40, link: 300 },
  skills: { max: 10, label: 30, items: 30, item: 40 },
  history: { max: 20, when: 30, what: 120, note: 80 },
  totalChars: 20_000,
} as const;

// 사이트 글 규칙(CLAUDE.md '글 쓰는 규칙'): 검은 사각형, 가운뎃점, em dash, 수학 마이너스는 화면에 쓰지 않음
const FORBIDDEN_CHARS = /[\u25a0\u00b7\u2014\u2212]/;
const FORBIDDEN_NOTE = '가운뎃점, em dash, 수학 마이너스, 검은 사각형 문자는 쓸 수 없습니다. 쉼표나 괄호로 바꿔 주세요.';

export type ReadResult = { ok: true; content: PortfolioContent } | { ok: false; message: string };

class Invalid extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 관리실이 보낸 내용을 검사하고 아는 칸만 골라 담음. 글자는 앞뒤 공백을 자르고 줄바꿈과 겹친 공백은 한 칸으로 */
export function readPortfolioContent(raw: unknown): ReadResult {
  let total = 0;

  const text = (value: unknown, where: string, max: number, required = true): string => {
    if (value === undefined || value === null) value = '';
    if (typeof value !== 'string') throw new Invalid(`${where}: 글자로 적어 주세요.`);
    const clean = value.replace(/\s+/g, ' ').trim();
    if (required && !clean) throw new Invalid(`${where}: 비어 있습니다.`);
    if (clean.length > max) throw new Invalid(`${where}: ${max}자까지 쓸 수 있습니다.`);
    if (FORBIDDEN_CHARS.test(clean)) throw new Invalid(`${where}: ${FORBIDDEN_NOTE}`);
    total += clean.length;
    return clean;
  };

  const optional = (value: unknown, where: string, max: number): string | undefined => text(value, where, max, false) || undefined;

  const list = (value: unknown, where: string, min: number, max: number): unknown[] => {
    if (!Array.isArray(value)) throw new Invalid(`${where}: 목록이 없습니다.`);
    if (value.length < min) throw new Invalid(`${where}: ${min}개 이상 넣어 주세요.`);
    if (value.length > max) throw new Invalid(`${where}: ${max}개까지 넣을 수 있습니다.`);
    return value;
  };

  const record = (value: unknown, where: string): Record<string, unknown> => {
    if (!isRecord(value)) throw new Invalid(`${where}: 모양이 맞지 않습니다.`);
    return value;
  };

  const richText = (value: unknown, where: string): RichText => {
    const limit = PORTFOLIO_LIMITS.entry;
    if (typeof value === 'string') return text(value, where, limit.point);
    const parts = list(value, where, 1, limit.parts).map((part, index): RichPart => {
      const at = `${where} 조각 ${index + 1}`;
      if (typeof part === 'string') return part.replace(/\s+/g, ' ');
      const item = record(part, at);
      if (typeof item.mark === 'string') return { mark: text(item.mark, `${at} 형광펜`, limit.point) };
      if (typeof item.pen === 'string') return { pen: text(item.pen, `${at} 손글씨`, limit.point) };
      throw new Invalid(`${at}: 모양이 맞지 않습니다.`);
    });
    // 줄 처음과 끝의 공백만 자름. 형광펜과 이어 붙는 안쪽 공백은 그대로 둠
    if (typeof parts[0] === 'string') parts[0] = parts[0].trimStart();
    const last = parts.length - 1;
    if (typeof parts[last] === 'string') parts[last] = (parts[last] as string).trimEnd();
    // 줄 전체 길이와 금지 문자는 조각을 이어 붙인 글로 봄
    const plain = parts.map((part) => (typeof part === 'string' ? part : 'mark' in part ? part.mark : part.pen)).join('');
    if (!plain.trim()) throw new Invalid(`${where}: 비어 있습니다.`);
    if (plain.length > limit.point) throw new Invalid(`${where}: ${limit.point}자까지 쓸 수 있습니다.`);
    if (FORBIDDEN_CHARS.test(plain)) throw new Invalid(`${where}: ${FORBIDDEN_NOTE}`);
    total += parts.reduce((sum, part) => sum + (typeof part === 'string' ? part.length : 0), 0);
    return parts;
  };

  const link = (value: unknown, where: string): string | undefined => {
    const url = optional(value, where, PORTFOLIO_LIMITS.entry.link);
    if (!url) return undefined;
    // 페이지에 링크로 걸리므로 https 주소만 받음 (javascript: 같은 주소를 막음)
    try {
      if (new URL(url).protocol === 'https:') return url;
    } catch { /* 아래에서 알림 */ }
    throw new Invalid(`${where}: https:// 로 시작하는 주소만 쓸 수 있습니다.`);
  };

  const entry = (value: unknown, where: string): PortfolioEntry => {
    const item = record(value, where);
    const limit = PORTFOLIO_LIMITS.entry;
    const live = item.live === true;
    return {
      title: text(item.title, `${where} 제목`, limit.title),
      period: text(item.period, `${where} 기간`, limit.period),
      ...(live ? { live } : {}),
      ...pick('award', optional(item.award, `${where} 수상`, limit.award)),
      ...pick('role', optional(item.role, `${where} 역할`, limit.role)),
      ...pick('desc', optional(item.desc, `${where} 설명`, limit.desc)),
      points: list(item.points, `${where} 내용`, 1, limit.points).map((point, index) => richText(point, `${where} 내용 ${index + 1}`)),
      stack: list(item.stack ?? [], `${where} 기술`, 0, limit.stack).map((tech, index) => text(tech, `${where} 기술 ${index + 1}`, limit.tech)),
      ...pick('link', link(item.link, `${where} 코드 주소`)),
    };
  };

  try {
    const body = record(raw, '포트폴리오');
    const limit = PORTFOLIO_LIMITS;
    const content: PortfolioContent = {
      lead: text(body.lead, '한 줄 소개', limit.lead),
      about: list(body.about, '소개', 1, limit.about.max).map((value, index) => {
        const item = record(value, `소개 ${index + 1}`);
        return { label: text(item.label, `소개 ${index + 1} 이름`, limit.about.label), text: text(item.text, `소개 ${index + 1} 글`, limit.about.text) };
      }),
      work: list(body.work, '경력', 1, limit.work).map((value, index) => entry(value, `경력 ${index + 1}`)),
      projects: list(body.projects, '프로젝트', 1, limit.projects).map((value, index) => entry(value, `프로젝트 ${index + 1}`)),
      skills: list(body.skills, '기술', 1, limit.skills.max).map((value, index) => {
        const item = record(value, `기술 ${index + 1}`);
        return {
          label: text(item.label, `기술 ${index + 1} 이름`, limit.skills.label),
          items: list(item.items, `기술 ${index + 1} 항목`, 1, limit.skills.items).map((tech, at) => text(tech, `기술 ${index + 1} 항목 ${at + 1}`, limit.skills.item)),
        };
      }),
      history: list(body.history, '이력', 1, limit.history.max).map((value, index) => {
        const item = record(value, `이력 ${index + 1}`);
        return {
          when: text(item.when, `이력 ${index + 1} 때`, limit.history.when),
          what: text(item.what, `이력 ${index + 1} 내용`, limit.history.what),
          ...pick('note', optional(item.note, `이력 ${index + 1} 비고`, limit.history.note)),
        };
      }),
    };
    if (total > limit.totalChars) throw new Invalid(`전체 글자 수는 ${limit.totalChars.toLocaleString('en-US')}자까지입니다. 지금 ${total.toLocaleString('en-US')}자입니다.`);
    return { ok: true, content };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, message: error.message };
    throw error;
  }
}

/** 빈 칸은 키째로 빼서 저장함. 화면은 없는 칸을 그리지 않음 */
function pick<K extends string>(key: K, value: string | undefined): Partial<Record<K, string>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, string>);
}

export abstract class PortfolioRepository {
  abstract find(): Promise<StoredPortfolio | null>;
  /** 저장된 판이 expectedVersion 일 때만 저장함 (아직 없으면 0). 그새 다른 곳에서 고쳤으면 null */
  abstract save(content: PortfolioContent, expectedVersion: number, updatedBy: string, at: Date): Promise<StoredPortfolio | null>;
  /** 고친 내용을 지워 기본판으로 돌림 */
  abstract clear(): Promise<void>;
}
