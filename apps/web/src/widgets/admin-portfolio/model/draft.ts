import { fromMarkup, joinList, splitList, toMarkup, type Entry, type PortfolioContent, type RichTextValue } from '@entities/portfolio';

// 관리실 포트폴리오 편집기의 입력 상태. 줄 목록은 textarea 한 칸에 한 줄씩, 기술 목록은 쉼표로 적음
// 칸마다 id 를 붙여 순서를 바꾸거나 지워도 React 가 입력 칸을 헷갈리지 않게 함

export interface EntryDraft {
  id: string;
  title: string;
  period: string;
  live: boolean;
  award: string;
  role: string;
  desc: string;
  /** 한 줄에 내용 하나. ==형광펜==, {{손글씨}} */
  points: string;
  /** 쉼표로 나눈 기술 */
  stack: string;
  link: string;
}

export interface Draft {
  lead: string;
  about: { id: string; label: string; text: string }[];
  work: EntryDraft[];
  projects: EntryDraft[];
  skills: { id: string; label: string; items: string }[];
  history: { id: string; when: string; what: string; note: string }[];
}

let seq = 0;
export const nextId = () => `pf${++seq}`;

export const emptyEntry = (): EntryDraft => ({ id: nextId(), title: '', period: '', live: false, award: '', role: '', desc: '', points: '', stack: '', link: '' });

const entryDraft = (entry: Entry): EntryDraft => ({
  id: nextId(),
  title: entry.title,
  period: entry.period,
  live: Boolean(entry.live),
  award: entry.award ?? '',
  role: entry.role ?? '',
  desc: entry.desc ?? '',
  points: entry.points.map(toMarkup).join('\n'),
  stack: joinList(entry.stack),
  link: entry.link ?? '',
});

export function toDraft(content: PortfolioContent): Draft {
  return {
    lead: content.lead,
    about: content.about.map((item) => ({ id: nextId(), label: item.label, text: item.text })),
    work: content.work.map(entryDraft),
    projects: content.projects.map(entryDraft),
    skills: content.skills.map((group) => ({ id: nextId(), label: group.label, items: joinList(group.items) })),
    history: content.history.map((item) => ({ id: nextId(), when: item.when, what: item.what, note: item.note ?? '' })),
  };
}

/** 빈 칸은 키째로 뺌. API 도 같은 모양으로 저장해서 저장 전후를 그대로 비교할 수 있음 */
const optional = <K extends string>(key: K, value: string): Partial<Record<K, string>> => (value.trim() ? ({ [key]: value.trim() } as Record<K, string>) : {});

const lines = (text: string): RichTextValue[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map(fromMarkup);

const entry = (draft: EntryDraft): Entry => ({
  title: draft.title.trim(),
  period: draft.period.trim(),
  ...(draft.live ? { live: true } : {}),
  ...optional('award', draft.award),
  ...optional('role', draft.role),
  ...optional('desc', draft.desc),
  points: lines(draft.points),
  stack: splitList(draft.stack),
  ...optional('link', draft.link),
});

export function fromDraft(draft: Draft): PortfolioContent {
  return {
    lead: draft.lead.trim(),
    about: draft.about.map((item) => ({ label: item.label.trim(), text: item.text.trim() })),
    work: draft.work.map(entry),
    projects: draft.projects.map(entry),
    skills: draft.skills.map((group) => ({ label: group.label.trim(), items: splitList(group.items) })),
    history: draft.history.map((item) => ({ when: item.when.trim(), what: item.what.trim(), ...optional('note', item.note) })),
  };
}

/** API 가 세는 것과 같게 화면에 보이는 글자만 셈 (형광펜 표시 기호는 빼고) */
export function countChars(content: PortfolioContent): number {
  const rich = (value: RichTextValue) =>
    typeof value === 'string' ? value.length : value.reduce((sum, part) => sum + (typeof part === 'string' ? part.length : 'mark' in part ? part.mark.length : part.pen.length), 0);
  const entryChars = (item: Entry) =>
    [item.title, item.period, item.award, item.role, item.desc, item.link, ...item.stack].reduce((sum, text) => sum + (text?.length ?? 0), 0) +
    item.points.reduce((sum, point) => sum + rich(point), 0);
  return (
    content.lead.length +
    content.about.reduce((sum, item) => sum + item.label.length + item.text.length, 0) +
    [...content.work, ...content.projects].reduce((sum, item) => sum + entryChars(item), 0) +
    content.skills.reduce((sum, group) => sum + group.label.length + group.items.reduce((total, tech) => total + tech.length, 0), 0) +
    content.history.reduce((sum, item) => sum + item.when.length + item.what.length + (item.note?.length ?? 0), 0)
  );
}

/** 목록에서 index 번째를 step 만큼 옮김. 끝을 넘으면 그대로 */
export function move<T>(items: readonly T[], index: number, step: -1 | 1): T[] {
  const next = [...items];
  const target = index + step;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}
