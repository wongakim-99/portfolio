import { Injectable, NotFoundException } from '@nestjs/common';
import { requireEntityId } from '../../../shared/application/require-id.js';
import { VideoPreviews } from '../../feed/index.js';
import { UserDirectory, type Identity } from '../../identity/index.js';
import { VisitsService } from '../../visits/index.js';
import {
  canRead, EXCERPT_LENGTH, isVisible, MAX_PAGE, NO_ROOM, POSTS_PER_PAGE, readMinutes, retryAt, viewPage, VISIBILITIES, type BlogPost, type BlogRoom,
  type Visibility,
} from '../domain/blog.js';
import { blogImageUrl, firstImage, plainText } from '../domain/blog-image.js';
import { AccessRequestRepository, BlogDraftRepository, BlogPostRepository, GrantRepository } from '../domain/blog.ports.js';
import { isEntityId } from '../../../shared/domain/entity-id.js';
import { BlogImagesService } from './blog-images.service.js';
import { BlogRoomsService } from './blog-rooms.service.js';
import { readerOf, ReaderAccess } from './reader-access.js';

const POST_MISSING = '글을 찾을 수 없습니다.';
const SIDEBAR_TAGS = 30;
// 관리실 조회수 표에 싣는 글 수. 주인장 혼자 쓰는 블로그라 넉넉히 둠
const VIEW_STATS_LIMIT = 500;

/** ?page= 를 1 이상 정수로. 없거나 잘못되면 null(커서 방식) */
function pageOf(raw: string | undefined): number | null {
  if (raw === undefined || !/^\d{1,4}$/.test(raw)) return null;
  const page = Number(raw);
  return page >= 1 ? Math.min(page, MAX_PAGE) : null;
}

/** 목록 거르기. tag 는 그 태그가 붙은 글, q 는 검색어, visibility 는 공개 범위 하나만, room 은 방 ID 하나(none 이면 방 없는 글) */
export interface ListOptions {
  before?: string;
  /** 1 부터 세는 쪽 번호. 있으면 커서 대신 씀 */
  page?: string;
  tag?: string;
  q?: string;
  visibility?: string;
  room?: string;
}

export interface BlogPostInput {
  title: string;
  body: string;
  visibility: Visibility;
  tags?: string[];
  /** 표지 사진 파일. 없으면 본문 첫 사진을 썸네일로 씀 */
  cover?: string | null;
  /** 글이 들 방. 없으면 방 밖(null) */
  roomId?: string | null;
}

// 목록 주소의 ?room= 을 저장소 거르기로. 모양이 틀린 값은 거르지 않음
function roomQuery(room: string | undefined): string | null | undefined {
  if (room === NO_ROOM) return null;
  return room && isEntityId(room) ? room : undefined;
}

// 화면에 보낼 방 이름표. 지워진 방이면 null
const roomLabel = (post: BlogPost, rooms: Map<string, BlogRoom>) => {
  const room = post.roomId ? rooms.get(post.roomId) : undefined;
  return room ? { id: room.id, name: room.name } : null;
};

// 썸네일 주소. 고른 표지가 없으면 본문 첫 사진인데, 잠긴 글은 본문을 못 읽으니 고른 표지만 보여 줌
function coverUrl(post: BlogPost, readable: boolean): string | null {
  const file = post.cover ?? (readable ? firstImage(post.body) : null);
  return file && blogImageUrl(file);
}

// 블로그 글 읽기, 쓰기. 잠긴 글도 목록에는 제목과 태그가 보이고 본문만 숨김
@Injectable()
export class BlogPostsService {
  constructor(
    private readonly posts: BlogPostRepository,
    private readonly requests: AccessRequestRepository,
    private readonly grants: GrantRepository,
    private readonly drafts: BlogDraftRepository,
    private readonly access: ReaderAccess,
    private readonly directory: UserDirectory,
    private readonly images: BlogImagesService,
    private readonly rooms: BlogRoomsService,
    private readonly videos: VideoPreviews,
    private readonly visits: VisitsService,
  ) {}

  private async roomMap() {
    return new Map((await this.rooms.list()).map((room) => [room.id, room]));
  }

  // 검색은 잠긴 글이면 제목과 태그만 뒤지고 본문은 보지 않음
  // 책상 목록은 쪽 번호(page), 코르크판과 숨은 터미널은 커서(before)로 넘김. 둘 다 오면 쪽 번호를 씀
  async list(viewer: Identity | null, { before, page: pageParam, tag, q, visibility, room }: ListOptions = {}) {
    const reader = readerOf(viewer);
    const query = q?.trim().slice(0, 40);
    const pageNumber = pageOf(pageParam);
    const filter = {
      includePrivate: Boolean(reader?.owner),
      before: pageNumber ? undefined : before && requireEntityId(before, POST_MISSING),
      tag,
      visibility: visibility && (VISIBILITIES as readonly string[]).includes(visibility) ? (visibility as Visibility) : undefined,
      room: roomQuery(room),
      search: query ? { text: query, bodyScope: reader?.owner ? 'all' as const : 'public' as const } : undefined,
    };
    const [results, total] = await Promise.all([
      this.posts.list(filter, POSTS_PER_PAGE + 1, pageNumber ? (pageNumber - 1) * POSTS_PER_PAGE : 0),
      // 쪽 수는 커서와 상관없이 거르기 전체로 셈
      this.posts.count({ ...filter, before: undefined }),
    ]);
    const page = results.slice(0, POSTS_PER_PAGE);
    const [grants, rooms] = await Promise.all([this.access.grantsOf(reader), this.roomMap()]);
    return {
      posts: page.map((post) => {
        const readable = canRead(post, reader, grants);
        return {
          id: post.id, title: post.title, visibility: post.visibility, locked: !readable, tags: post.tags, cover: coverUrl(post, readable),
          room: roomLabel(post, rooms),
          excerpt: readable ? plainText(post.body).slice(0, EXCERPT_LENGTH) : null, readMinutes: readable ? readMinutes(post.body) : null,
          createdAt: post.createdAt, updatedAt: post.updatedAt,
        };
      }),
      nextCursor: results.length > POSTS_PER_PAGE ? page.at(-1)!.id : null,
      total,
      page: pageNumber ?? null,
      pageSize: POSTS_PER_PAGE,
    };
  }

  // 목록 옆 사이드바: 방별 글 수, 공개 범위별 글 수, 많이 쓴 태그, 블로그 주인 소개
  // 방 글 수는 보는 사람에게 보이는 글만 셈 (나만 보기 글은 주인장에게만)
  async summary(viewer: Identity | null) {
    const owner = Boolean(readerOf(viewer)?.owner);
    const [{ byVisibility, byRoom, tags }, owners, rooms] = await Promise.all([
      this.posts.counts(owner, SIDEBAR_TAGS), this.directory.owners(), this.rooms.list(),
    ]);
    const first = owners[0];
    return {
      rooms: rooms.map((room) => ({ id: room.id, name: room.name, count: byRoom[room.id] ?? 0 })),
      unsorted: byRoom[NO_ROOM] ?? 0,
      total: Object.values(byVisibility).reduce((sum, count) => sum + (count ?? 0), 0),
      public: byVisibility.public ?? 0,
      approved: byVisibility.approved ?? 0,
      private: owner ? (byVisibility.private ?? 0) : null,
      tags,
      owner: first ? { id: first.id, name: first.name, bio: first.bio, avatarUrl: first.avatarUrl } : null,
    };
  }

  private async find(id: string): Promise<BlogPost> {
    const post = await this.posts.findById(requireEntityId(id, POST_MISSING));
    if (!post) throw new NotFoundException(POST_MISSING);
    return post;
  }

  // 못 읽는 글은 본문 대신 null 과, 로그인했다면 내가 보낸 요청의 상태를 줌
  // videos 는 본문 속 유튜브 영상 가운데 저장할 때 확인해 둔 것. 화면이 유튜브 링크만 있는 줄을 카드로 그림
  async get(id: string, viewer: Identity | null) {
    const reader = readerOf(viewer);
    const post = await this.find(id);
    if (!isVisible(post, reader)) throw new NotFoundException(POST_MISSING);
    const [grants, rooms] = await Promise.all([this.access.grantsOf(reader), this.roomMap()]);
    const readable = canRead(post, reader, grants);
    return {
      id: post.id, title: post.title, visibility: post.visibility, locked: !readable, tags: post.tags,
      cover: coverUrl(post, readable), coverFile: post.cover, room: roomLabel(post, rooms),
      body: readable ? post.body : null, readMinutes: readable ? readMinutes(post.body) : null,
      videos: readable ? await this.videos.known(post.body) : [],
      createdAt: post.createdAt, updatedAt: post.updatedAt,
      request: !readable && reader ? await this.requestState(reader.id, post.id) : null,
      // 조회수는 주인장에게만 보여 줌
      views: reader?.owner ? await this.visits.total(viewPage(post.id)) : null,
    };
  }

  /** 글을 받아 읽기 시작한 사람을 글마다 IP 하나당 평생 한 번 셈. 주인장 본인과 못 읽는(잠긴) 글은 세지 않음 */
  async recordView(id: string, viewer: Identity | null, ipHash: string) {
    const reader = readerOf(viewer);
    if (reader?.owner) return;
    const post = await this.find(id);
    if (!isVisible(post, reader) || !canRead(post, reader, await this.access.grantsOf(reader))) return;
    await this.visits.hit(viewPage(post.id), ipHash);
  }

  /** 관리실 글 조회수 표. 나만 보기 글까지 모든 글을 조회수 많은 순으로 */
  async viewStats() {
    const posts = await this.posts.list({ includePrivate: true }, VIEW_STATS_LIMIT);
    const totals = await this.visits.totals(posts.map((post) => viewPage(post.id)));
    return posts
      .map((post) => ({ id: post.id, title: post.title, visibility: post.visibility, createdAt: post.createdAt, views: totals.get(viewPage(post.id)) ?? 0 }))
      .sort((a, b) => b.views - a.views || b.createdAt.getTime() - a.createdAt.getTime());
  }

  async requestState(userId: string, postId: string) {
    const request = await this.requests.find(userId, postId);
    return request && { status: request.status, createdAt: request.createdAt, retryAt: retryAt(request) };
  }

  async create(input: BlogPostInput, author: Identity) {
    const roomId = await this.rooms.requireRoom(input.roomId);
    const post = await this.posts.create({
      title: input.title, body: input.body, visibility: input.visibility, tags: input.tags ?? [], cover: input.cover ?? null, roomId, authorId: author.id,
    });
    await this.images.syncPost(post.id, post.body, post.cover);
    await this.videos.remember(post.body);
    // 올렸으니 쓰던 새 글의 임시 글은 더 이어 쓸 일이 없음
    await this.drafts.delete(author.id, null);
    return this.get(post.id, author);
  }

  async edit(id: string, input: BlogPostInput, author: Identity) {
    const post = await this.find(id);
    const cover = input.cover ?? null;
    // roomId 를 아예 보내지 않으면(예전 화면) 방은 그대로 둠
    const roomId = input.roomId === undefined ? post.roomId : await this.rooms.requireRoom(input.roomId);
    await this.posts.update(post.id, { title: input.title, body: input.body, visibility: input.visibility, tags: input.tags ?? [], cover, roomId });
    // 본문이나 표지에서 뺀 사진은 사진 저장소에서도 지움
    await this.images.syncPost(post.id, input.body, cover);
    await this.videos.remember(input.body);
    // 다른 기기에서 고치다 만 것도 이제 옛 글을 고친 것이라 같이 지움
    await this.drafts.deleteForPost(post.id);
    // 공개하거나 나만 보기로 돌리면 이 글에 온 요청은 더 기다릴 일이 없음
    if (input.visibility !== 'approved') await this.requests.deleteForPost(post.id);
    return this.get(post.id, author);
  }

  // 글을 지우면 그 글에 온 요청과 그 글만 허락한 것, 그 글을 고치던 임시 글, 그 글의 사진도 같이 지움
  async remove(id: string): Promise<void> {
    if (!(await this.posts.delete(requireEntityId(id, POST_MISSING)))) throw new NotFoundException(POST_MISSING);
    await Promise.all([
      this.requests.deleteForPost(id), this.grants.deleteForPost(id), this.drafts.deleteForPost(id), this.images.removeForPost(id),
    ]);
  }
}
