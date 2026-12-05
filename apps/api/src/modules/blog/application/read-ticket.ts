import { createHmac, timingSafeEqual } from 'node:crypto';

// 읽음 표. '발급 시각.서명' 꼴이고, 서명 키는 방문자 IP 해시(서버 salt 가 섞임)라 다른 IP 에서 쓰거나 꾸며 낼 수 없음
// 서버가 표의 발급 시각으로 머문 시간을 재므로, 브라우저가 기다린 척하고 바로 보내도 세지 않음

const sign = (visitor: string, postId: string, issuedAt: number) => createHmac('sha256', visitor).update(`read:${postId}:${issuedAt}`).digest('base64url');

export const issueReadTicket = (visitor: string, postId: string, issuedAt: number) => `${issuedAt}.${sign(visitor, postId, issuedAt)}`;

/** 이 방문자와 이 글에 낸 표면 발급 시각, 아니면 null */
export function readTicketIssuedAt(ticket: string, visitor: string, postId: string): number | null {
  const match = /^(\d{13})\.([\w-]{43})$/.exec(ticket);
  if (!match) return null;
  const issuedAt = Number(match[1]);
  const expected = Buffer.from(sign(visitor, postId, issuedAt));
  const given = Buffer.from(match[2]!);
  return expected.length === given.length && timingSafeEqual(expected, given) ? issuedAt : null;
}
