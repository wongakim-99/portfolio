import type { RichText } from '../model/content';

// 관리실 편집기에서 한 줄 글의 형광펜과 손글씨 메모를 글자로 적는 방법
// ==1분 이내== 는 형광펜, {{(2026.11)}} 은 손글씨 메모. 저장할 때 API 가 받는 모양({ mark }, { pen })으로 바꿈
const TOKEN = /==(.+?)==|\{\{(.+?)\}\}/g;

/** { mark }, { pen } 조각을 편집기 글자로 */
export function toMarkup(value: RichText): string {
  if (typeof value === 'string') return value;
  return value.map((part) => (typeof part === 'string' ? part : 'mark' in part ? `==${part.mark}==` : `{{${part.pen}}}`)).join('');
}

/** 편집기 글자를 한 줄 글로. 표시가 없으면 그냥 문자열 */
export function fromMarkup(text: string): RichText {
  const parts: (string | { mark: string } | { pen: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const [whole, mark, pen] = match;
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(mark !== undefined ? { mark } : { pen: pen! });
    last = match.index + whole.length;
  }
  if (!parts.length) return text;
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** 쉼표로 나눈 목록. 'AWS (EB, ALB)' 처럼 괄호 안의 쉼표는 나누지 않음 */
export function splitList(text: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      items.push(current);
      current = '';
    } else current += char;
  }
  items.push(current);
  return items.map((item) => item.trim()).filter(Boolean);
}

export const joinList = (items: readonly string[]) => items.join(', ');
