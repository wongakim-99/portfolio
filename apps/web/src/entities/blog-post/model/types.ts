import type { YoutubeVideo } from '@shared/ui';

// apps/api/src/modules/blog/application/blog-posts.service.ts 의 응답 모양

/** public 은 누구나, approved 는 주인장이 허락한 회원만, private 은 주인장만 읽음 */
export type Visibility = 'public' | 'approved' | 'private';

/** 글이 든 방의 이름표 */
export interface BlogRoomRef {
  id: string;
  name: string;
}

/** 방과 그 방에 든 글 수 */
export interface BlogRoom extends BlogRoomRef {
  count: number;
}

export interface BlogPostSummary {
  id: string;
  title: string;
  visibility: Visibility;
  /** 지금 보는 사람이 본문을 못 읽으면 true. 제목과 태그만 보임 */
  locked: boolean;
  tags: string[];
  /** 썸네일 주소. 고른 표지가 없으면 본문 첫 사진. 잠긴 글은 고른 표지만 */
  cover: string | null;
  /** 글이 든 방. 아직 방이 없으면 null */
  room: BlogRoomRef | null;
  /** 본문 앞 220자 (마크다운 기호를 뺀 글자). 잠긴 글이면 null */
  excerpt: string | null;
  /** 읽는 데 걸리는 분. 잠긴 글이면 null */
  readMinutes: number | null;
  createdAt: string;
  updatedAt: string;
}

/** 잠긴 글에 내가 보낸 열람 요청. 거절되면 retryAt 이후에 다시 보낼 수 있음 */
export interface AccessRequestState {
  status: 'pending' | 'rejected';
  createdAt: string;
  retryAt: string | null;
}

export interface BlogPost extends Omit<BlogPostSummary, 'excerpt'> {
  /** 글쓴이(주인장) 계정 ID. 댓글의 '글쓴이' 표시에 씀 */
  authorId: string;
  /** 마크다운 본문. 잠긴 글이면 null */
  body: string | null;
  /** 글쓴이가 고른 표지 사진 파일. 고르지 않았으면 null */
  coverFile: string | null;
  /** 잠긴 글을 로그인한 회원이 볼 때만. 아직 요청하지 않았으면 null */
  request: AccessRequestState | null;
  /** 본문 속 유튜브 영상 가운데 저장할 때 확인해 둔 것. 잠긴 글이면 빈 배열 */
  videos: YoutubeVideo[];
  /** 열어 본 사람과 끝까지 읽은 사람 수(방문자 하나당 한 번). 주인장에게만 오고 다른 사람에게는 null */
  reads: ReadCounts | null;
  /** 조회수에 셀 수 있는 사람이 읽을 수 있는 글에만 오는 읽음 표. 주인장, 봇, 잠긴 글이면 null */
  readTicket: ReadTicket | null;
}

export interface ReadCounts {
  opened: number;
  finished: number;
}

/** 글을 받을 때 같이 오는 읽음 표. 서버도 표를 받은 시각으로 같은 시간을 다시 잼 */
export interface ReadTicket {
  token: string;
  /** 화면에 이만큼 보이고 손짓이 있었으면 열어 봄 */
  openAfterMs: number;
  /** 글 끝까지 내려가고 이만큼 보였으면 끝까지 읽음 */
  finishAfterMs: number;
}

/** GET /api/blog/admin/views. 관리실 글 조회수 표와 최근 30일 날짜별 수 */
export interface BlogReadStats {
  posts: (ReadCounts & { id: string; title: string; visibility: Visibility; createdAt: string })[];
  daily: (ReadCounts & { day: string })[];
}

export interface BlogPostPage {
  posts: BlogPostSummary[];
  nextCursor: string | null;
  /** 거르기에 맞는 글 전체 수. 쪽 수 계산에 씀 */
  total: number;
  /** 쪽 번호로 받았으면 그 번호, 커서로 받았으면 null */
  page: number | null;
  pageSize: number;
}

export interface BlogPostInput {
  title: string;
  body: string;
  visibility: Visibility;
  tags: string[];
  /** 표지 사진 파일. null 이면 본문 첫 사진을 썸네일로 씀 */
  cover: string | null;
  /** 글이 들 방. null 이면 방 밖 */
  roomId: string | null;
}

/** 책상 달력 하루 (GET /calendar?month=). minutes 는 그날 글을 고친 분 수, posts 는 그날 올린 글 가운데 보이는 것 */
export interface CalendarDay {
  /** 서울 날짜 2026-11-27 */
  day: string;
  minutes: number;
  posts: { id: string; title: string }[];
}

export interface BlogCalendar {
  month: string;
  /** 쓴 분이나 올린 글이 있는 날만 */
  days: CalendarDay[];
}

/** 쓰다 만 글. 서버(GET /drafts/:key)나 이 브라우저에 남김. savedAt 은 마지막으로 남긴 때 */
export interface BlogDraft extends BlogPostInput {
  savedAt: string;
}

/** 관리실의 방 목록 (나만 보기 글까지 센 글 수)과 아직 방이 없는 글 수 */
export interface RoomOverview {
  rooms: BlogRoom[];
  unsorted: number;
}

/** AI 가 방 없는 글에 고른 방. 저장 전이라 주인장이 확인하고 고침 */
export interface RoomSuggestion {
  post: { id: string; title: string; visibility: Visibility };
  roomId: string | null;
}

/** 블로그에 올린 사진 한 장 */
export interface BlogImage {
  file: string;
  url: string;
  width: number;
  height: number;
}

/** 목록 거르기. 블로그 주소의 ?room=, ?tag=, ?q=, ?visibility= 와 같음. room 이 NO_ROOM 이면 방 없는 글 */
export interface BlogListQuery {
  room?: string | null;
  tag?: string | null;
  q?: string | null;
  visibility?: Visibility | null;
  /** 목록 모양. board 면 코르크판에 꽂아 보기. API 거르기에는 쓰지 않고 주소로만 이어 감 */
  view?: 'board' | null;
  /** 책상 목록의 쪽 번호. 1 이면 주소에 남기지 않음 */
  page?: number | null;
}

/** 방 없는 글을 고르는 ?room= 값 (API 의 NO_ROOM) */
export const NO_ROOM = 'none';
export const ROOM_NAME_MAX = 20;

/** 목록 옆 사이드바. 방 글 수와 private 은 보는 사람에게 보이는 글만 셈 */
export interface BlogSummary {
  rooms: BlogRoom[];
  /** 아직 방이 없는 글 수 */
  unsorted: number;
  total: number;
  public: number;
  approved: number;
  private: number | null;
  tags: { name: string; count: number }[];
  owner: { id: string; name: string; bio: string; avatarUrl: string | null } | null;
}

/** 글 길이 제한. API DTO(apps/api/src/modules/blog/presentation/blog.dto.ts)와 같은 값 */
export const BLOG_LIMITS = { titleMin: 2, titleMax: 120, bodyMin: 1, bodyMax: 50_000, requestMax: 300, tagMax: 8, tagLength: 20 } as const;

export const VISIBILITY_LABEL: Record<Visibility, string> = {
  public: '전체 공개',
  approved: '허락한 사람만',
  private: '나만 보기',
};

/** GET /api/blog/posts/:id/comments 의 댓글 하나 (apps/api/src/modules/blog/application/blog-comments.service.ts). 피드 답글과 같은 모양에서 하트만 없음 */
export interface BlogComment {
  id: string;
  postId: string;
  body: string;
  /** 답글이면 그 타래의 첫 댓글. 글에 바로 단 댓글은 null */
  parentId: string | null;
  /** 누구의 댓글에 답했는지 */
  replyToName: string | null;
  video: YoutubeVideo | null;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  createdAt: string;
}

export interface BlogCommentPage {
  comments: BlogComment[];
  nextCursor: string | null;
}
