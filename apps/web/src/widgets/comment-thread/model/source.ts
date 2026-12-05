import type { Comment, CommentPage } from '@entities/comment';
import type { ReportTarget } from '@entities/report';

/**
 * 답글 타래가 쓰는 저장 창구. 피드 글 답글과 블로그 글 댓글이 같은 타래 모양을 씀
 * key 가 바뀔 때만 처음부터 다시 받아서, 화면이 그릴 때마다 새로 만들어 넘겨도 됨
 */
export interface CommentSource {
  key: string;
  /** 타래 제목과 안내 글에 쓰는 이름. 피드는 '답글', 블로그는 '댓글' */
  noun: '답글' | '댓글';
  list: (after: string | null) => Promise<CommentPage>;
  create: (body: string, parentId?: string) => Promise<Comment>;
  update: (id: string, body: string) => Promise<Pick<Comment, 'body' | 'video'>>;
  remove: (id: string) => Promise<unknown>;
  /** 남의 답글을 지울 수 있을 때만. 피드는 관리자, 블로그는 주인장 */
  moderate?: { label: string; confirm: string; remove: (id: string) => Promise<unknown> };
  /** 하트를 쓰는 곳만 (피드) */
  likes?: boolean;
  /** 신고를 받는 곳만 (피드) */
  onReport?: (target: ReportTarget) => void;
}
