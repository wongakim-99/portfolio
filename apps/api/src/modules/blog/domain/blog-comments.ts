// 블로그 글 댓글. 피드 답글처럼 글에 바로 단 댓글과, 그 댓글에 단 답글 한 단계
// 글쓴이 이름과 사진은 저장하지 않고 읽을 때 계정에서 가져옴. 이름을 바꾸거나 탈퇴해도 따로 맞출 것이 없음

export interface BlogComment {
  id: string;
  postId: string;
  /** 답글이면 그 타래의 첫 댓글. 글에 바로 단 댓글은 null */
  parentId: string | null;
  /** 누구의 댓글에 답했는지 (그 사람의 계정 ID) */
  replyToId: string | null;
  body: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
}

export const COMMENTS_PER_PAGE = 40;
/** 댓글 길이. 피드 답글과 같은 값이고 화면(apps/web 의 COMMENT_LIMITS)도 같은 값을 씀 */
export const COMMENT_MAX = 2_000;
/** 계정이 없어진 사람의 댓글에 보여 줄 이름 */
export const GONE_NAME = '탈퇴한 회원';

/** 답글에 단 답글은 그 타래의 첫 댓글 아래에 둠 (한 단계만) */
export const threadRoot = (parent: Pick<BlogComment, 'id' | 'parentId'>) => parent.parentId ?? parent.id;
