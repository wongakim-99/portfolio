import { createBlogComment, deleteBlogComment, listBlogComments, updateBlogComment, type BlogComment } from '@entities/blog-post';
import { createComment, deleteComment, deleteCommentAsAdmin, listComments, updateComment, type Comment } from '@entities/comment';
import type { ReportTarget } from '@entities/report';
import type { CommentSource } from '../model/source';

/** 피드 글 답글. 하트와 신고가 있고, 관리자(content:moderate)는 남의 답글을 지움 */
export function feedCommentSource(postId: string, options: { canModerate: boolean; onReport: (target: ReportTarget) => void }): CommentSource {
  return {
    key: `feed:${postId}`,
    noun: '답글',
    list: (after) => listComments(postId, after),
    create: (body, parentId) => createComment(postId, body, parentId).then(({ comment }) => comment),
    update: (id, body) => updateComment(id, body).then(({ comment }) => comment),
    remove: deleteComment,
    moderate: options.canModerate ? { label: '관리자 삭제', confirm: '관리자 권한으로 이 답글을 삭제할까요?', remove: deleteCommentAsAdmin } : undefined,
    likes: true,
    onReport: options.onReport,
  };
}

// 블로그 댓글에는 하트가 없어서 타래가 쓰는 모양에 맞춰 비워 둠
const asComment = (comment: BlogComment): Comment => ({ ...comment, likeCount: 0, liked: false });

/** 블로그 글 댓글. 하트와 신고는 없고, 주인장(blog:write)은 남의 댓글을 지움 */
export function blogCommentSource(postId: string, options: { canModerate: boolean }): CommentSource {
  return {
    key: `blog:${postId}`,
    noun: '댓글',
    list: (after) => listBlogComments(postId, after).then((page) => ({ comments: page.comments.map(asComment), nextCursor: page.nextCursor })),
    create: (body, parentId) => createBlogComment(postId, body, parentId).then(({ comment }) => asComment(comment)),
    update: (id, body) => updateBlogComment(id, body).then(({ comment }) => comment),
    remove: deleteBlogComment,
    moderate: options.canModerate ? { label: '삭제', confirm: '주인장 권한으로 이 댓글을 삭제할까요?', remove: deleteBlogComment } : undefined,
  };
}
