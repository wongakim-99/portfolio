import { issueReadTicket, readTicketIssuedAt } from '../src/modules/blog/application/read-ticket.js';
import { fillDays, finishAfterMs, OPEN_AFTER_MS, stageWait, TICKET_MAX_AGE_MS, ticketRipe } from '../src/modules/blog/domain/blog-reads.js';

describe('글별 조회수 규칙', () => {
  it('끝까지 읽음은 읽는 시간의 1/4 을 기다리되 10초에서 2분 사이로 묶음', () => {
    expect(finishAfterMs(1)).toBe(15_000);
    expect(finishAfterMs(0)).toBe(10_000);
    expect(finishAfterMs(11)).toBe(120_000);
    expect(stageWait('open', 11)).toBe(OPEN_AFTER_MS);
    expect(stageWait('finish', 4)).toBe(60_000);
  });

  it('표는 기다릴 시간이 지나야 받고, 12시간이 넘으면 버림', () => {
    const issuedAt = 1_000_000;
    expect(ticketRipe(issuedAt, issuedAt + 4_999, OPEN_AFTER_MS)).toBe(false);
    expect(ticketRipe(issuedAt, issuedAt + 5_000, OPEN_AFTER_MS)).toBe(true);
    expect(ticketRipe(issuedAt, issuedAt + TICKET_MAX_AGE_MS + 1, OPEN_AFTER_MS)).toBe(false);
  });

  it('표는 낸 방문자와 글에만 맞고, 고치거나 꾸민 표는 받지 않음', () => {
    const issuedAt = Date.UTC(2026, 11, 5, 9);
    const ticket = issueReadTicket('visitor-a', 'post-1', issuedAt);
    expect(readTicketIssuedAt(ticket, 'visitor-a', 'post-1')).toBe(issuedAt);
    expect(readTicketIssuedAt(ticket, 'visitor-b', 'post-1')).toBeNull();
    expect(readTicketIssuedAt(ticket, 'visitor-a', 'post-2')).toBeNull();
    // 발급 시각만 앞당기면 서명이 안 맞음
    expect(readTicketIssuedAt(ticket.replace(String(issuedAt), String(issuedAt - 60_000)), 'visitor-a', 'post-1')).toBeNull();
    expect(readTicketIssuedAt('garbage', 'visitor-a', 'post-1')).toBeNull();
    expect(readTicketIssuedAt(`${issuedAt}.short`, 'visitor-a', 'post-1')).toBeNull();
  });

  it('기록이 없는 날은 0 으로 채움', () => {
    expect(fillDays(['2026-12-04', '2026-12-05'], new Map([['2026-12-05', { opened: 3, finished: 1 }]]))).toEqual([
      { day: '2026-12-04', opened: 0, finished: 0 },
      { day: '2026-12-05', opened: 3, finished: 1 },
    ]);
  });
});
