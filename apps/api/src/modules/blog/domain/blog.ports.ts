import type { AccessRequest, BlogDraft, BlogPost, BlogPostContent, BlogRoom, Grant, Visibility } from './blog.js';
import type { BlogComment } from './blog-comments.js';
import type { ReadCounts } from './blog-reads.js';
import type { ProofSubmission } from './proof.js';

export interface BlogListFilter {
  /** 주인장이면 나만 보기 글까지 */
  includePrivate: boolean;
  before?: string;
  tag?: string;
  visibility?: Visibility;
  /** 방 ID 하나, 또는 null 이면 아직 방이 없는 글 */
  room?: string | null;
  /** 제목과 태그는 늘 찾고, 본문은 bodyScope 가 all 이면 모든 글, public 이면 누구나 읽는 글에서만 찾음 */
  search?: { text: string; bodyScope: 'all' | 'public' };
}

export interface BlogCounts {
  byVisibility: Partial<Record<Visibility, number>>;
  /** 방 ID 별 글 수. 방이 없는 글은 키가 null 인 대신 NO_ROOM('none') */
  byRoom: Record<string, number>;
  tags: { name: string; count: number }[];
}

export abstract class BlogPostRepository {
  /** skip 은 쪽 번호로 넘길 때 앞쪽 글 수. 커서(before)와 같이 쓰지 않음 */
  abstract list(filter: BlogListFilter, limit: number, skip?: number): Promise<BlogPost[]>;
  /** 거르기에 맞는 글 수. 쪽 번호 계산에 씀 */
  abstract count(filter: BlogListFilter): Promise<number>;
  /** 공개 범위별 글 수와 많이 쓴 태그 */
  abstract counts(includePrivate: boolean, tagLimit: number): Promise<BlogCounts>;
  abstract findById(id: string): Promise<BlogPost | null>;
  abstract findMany(ids: string[]): Promise<BlogPost[]>;
  abstract create(input: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'>): Promise<BlogPost>;
  abstract update(id: string, input: BlogPostContent): Promise<void>;
  abstract delete(id: string): Promise<boolean>;
  /** from 이후 to 전에 올린 글. 책상 달력의 도장 */
  abstract createdBetween(from: Date, to: Date, includePrivate: boolean): Promise<BlogPost[]>;
  /** 아직 방이 없는 글, 최근 것부터 */
  abstract withoutRoom(limit: number): Promise<BlogPost[]>;
  /** 글마다 방을 정함. 없는 글은 넘어감 */
  abstract assignRooms(assignments: { postId: string; roomId: string }[]): Promise<number>;
  /** 이 방에 든 글을 모두 방 밖(null)으로 뺌. 방을 지울 때 씀 */
  abstract clearRoom(roomId: string): Promise<void>;
}

// 쓰다 만 글. 글쓴이와 글(새 글이면 null) 한 쌍에 하나만 있고, 다시 저장하면 덮어씀
export abstract class BlogDraftRepository {
  abstract find(authorId: string, postId: string | null): Promise<BlogDraft | null>;
  abstract save(authorId: string, postId: string | null, content: BlogPostContent): Promise<BlogDraft>;
  abstract delete(authorId: string, postId: string | null): Promise<void>;
  /** 이 글을 고치던 임시 글을 글쓴이 상관없이 지움. 글을 고쳐 올리거나 지울 때 씀 */
  abstract deleteForPost(postId: string): Promise<void>;
  /** 모든 임시 글의 본문과 표지. 임시 글에 든 사진을 치우지 않으려고 씀 */
  abstract contents(): Promise<Pick<BlogDraft, 'body' | 'cover'>[]>;
}

// 책상 달력의 쓴 시간. 글쓴이와 서울 날짜마다 글을 고친 분을 겹치지 않게 모음
export abstract class WritingLogRepository {
  /** 날짜마다 분을 더함. 이미 있는 분은 다시 세지 않음 */
  abstract add(authorId: string, byDay: Map<string, number[]>): Promise<void>;
  /** first 부터 last 까지(서울 날짜, 둘 다 포함) 날짜마다 쓴 분 수. 글쓴이는 모두 더함 */
  abstract between(first: string, last: string): Promise<{ day: string; minutes: number }[]>;
}

// 블로그 방 목록. 이름은 겹치지 않음
export abstract class BlogRoomRepository {
  /** 정한 순서대로 */
  abstract list(): Promise<BlogRoom[]>;
  /** 같은 이름이 있으면 null */
  abstract create(name: string, order: number): Promise<BlogRoom | null>;
  /** 같은 이름이 있으면 false, 없는 방이면 null */
  abstract rename(id: string, name: string): Promise<boolean | null>;
  abstract reorder(ids: string[]): Promise<void>;
  abstract delete(id: string): Promise<boolean>;
}

/** 방을 고를 글. 본문은 앞부분만 */
export interface RoomCandidate {
  id: string;
  title: string;
  tags: string[];
  text: string;
}

// 글 내용을 읽고 알맞은 방을 고름 (바깥 AI). 못 쓰면(키 없음, 오류) null. 고른 방은 주인장이 확인한 뒤에만 저장함
export abstract class RoomClassifier {
  abstract suggest(posts: RoomCandidate[], rooms: Pick<BlogRoom, 'id' | 'name'>[], signal: AbortSignal): Promise<Map<string, string | null> | null>;
}

export abstract class AccessRequestRepository {
  abstract find(userId: string, postId: string): Promise<AccessRequest | null>;
  /** 같은 사람이 같은 글에 이미 요청이 있으면 false */
  abstract create(input: { userId: string; postId: string; message: string }): Promise<boolean>;
  abstract delete(id: string): Promise<void>;
  abstract deleteForPost(postId: string): Promise<void>;
  abstract deleteForUser(userId: string): Promise<void>;
  abstract pending(limit: number): Promise<AccessRequest[]>;
  abstract findPending(id: string): Promise<AccessRequest | null>;
  /** 기다리던 요청이면 거절로 바꾸고 true */
  abstract reject(id: string, at: Date): Promise<boolean>;
}

export abstract class GrantRepository {
  abstract forUser(userId: string): Promise<Grant[]>;
  /** 이미 있으면 그대로 둠 */
  abstract grant(userId: string, postId: string | null): Promise<void>;
  abstract deleteForPost(postId: string): Promise<void>;
  abstract latest(limit: number): Promise<Grant[]>;
  abstract delete(id: string): Promise<boolean>;
}

// 열람 요청이 오면 주인장에게, 허락하면 요청한 사람에게 알림. 못 보내도 요청과 허락은 그대로 남음
export abstract class BlogNotifier {
  abstract requestReceived(requesterName: string, postTitle: string): void;
  abstract granted(userId: string, grantedPostTitle: string | null, requestedPostId: string): void;
  /** 증명 채점의 오늘 AI 한도를 다 썼을 때 주인장에게 한 번 알림 */
  abstract proofLimitReached(limit: number): void;
}

// 올린 블로그 사진의 기록. 어느 글에 붙었는지 적어 두고, 글에서 빠지거나 글이 지워지면 사진 저장소에서도 지움
export abstract class BlogImageRepository {
  abstract create(input: { file: string; size: number }): Promise<void>;
  /** 아직 아무 글에도 붙지 않았거나 이 글에 붙은 사진만 이 글에 붙임 */
  abstract attach(files: string[], postId: string): Promise<void>;
  abstract filesForPost(postId: string): Promise<string[]>;
  /** 글에 붙지 않은 채 before 보다 먼저 올린 사진. keep 에 든 파일은 뺌 */
  abstract orphans(before: Date, keep: string[]): Promise<string[]>;
  abstract delete(files: string[]): Promise<void>;
}

// 잠긴 글의 증명을 읽고 빨간 펜 채점평을 한 조각씩 흘려보냄. 채점기를 못 쓰면(키 없음, 바깥 오류) null
// 채점기는 글 내용을 모르고, 무엇을 돌려주든 글이 열리지 않음
export abstract class ProofGrader {
  abstract grade(submission: ProofSubmission, signal: AbortSignal): Promise<AsyncIterable<string> | null>;
}

// 증명 채점에서 바깥 AI 를 부른 횟수. 날마다 방문자별, 사이트 전체로 세고 DB 에 남겨 배포해도 이어서 셈
export abstract class ProofUsageRepository {
  /** 두 한도 안이면 한 번 쓰고 오늘 사이트 전체 횟수를, 하나라도 넘었으면 null */
  abstract take(day: string, visitor: string, limits: { total: number; perVisitor: number }): Promise<number | null>;
  abstract total(day: string): Promise<number>;
}

// 글별 읽음 기록. 글마다 방문자(IP 해시) 하나당 한 줄이고, 연 때와 끝까지 읽은 때를 남김
// 홈 방문 수처럼 지우지 않아서 같은 사람은 평생 한 번만 셈. IP 원문과 브라우저 정보는 남기지 않음
export abstract class BlogReadRepository {
  /** 처음 연 방문자면 true */
  abstract open(postId: string, visitor: string, at: Date): Promise<boolean>;
  /** 열어 둔 줄에 끝까지 읽은 때를 처음 남기면 true */
  abstract finish(postId: string, visitor: string, at: Date): Promise<boolean>;
  /** 글마다 열어 본 수와 끝까지 읽은 수. 아무도 안 연 글은 빠짐 */
  abstract totals(postIds: string[]): Promise<Map<string, ReadCounts>>;
  /** since 부터 서울 날짜별로 처음 연 수와 처음 끝까지 읽은 수 */
  abstract daily(since: Date): Promise<Map<string, ReadCounts>>;
  /** 글이 지워지면 그 글의 기록도 지움 */
  abstract deleteForPost(postId: string): Promise<void>;
}

// 블로그 글 댓글. 오래된 순서로 쌓고 after 뒤를 이어 꺼냄
export abstract class BlogCommentRepository {
  abstract create(input: { postId: string; parentId: string | null; replyToId: string | null; body: string; authorId: string }): Promise<BlogComment>;
  abstract findById(id: string): Promise<BlogComment | null>;
  abstract listForPost(postId: string, after: string | undefined, limit: number): Promise<BlogComment[]>;
  abstract updateBody(id: string, body: string): Promise<BlogComment>;
  /** 이 댓글에 달린 답글 ID */
  abstract idsForParent(id: string): Promise<string[]>;
  abstract deleteMany(ids: string[]): Promise<void>;
  abstract deleteForPost(postId: string): Promise<void>;
}
