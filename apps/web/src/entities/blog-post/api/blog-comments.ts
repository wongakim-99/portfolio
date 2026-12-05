import { blogRequest } from '@shared/api';
import type { BlogComment, BlogCommentPage } from '../model/types';

/** 오래된 순서로 40개씩. after 뒤의 댓글을 이어 받음. 글을 읽을 수 있는 사람만 */
export const listBlogComments = (postId: string, after?: string | null) =>
  blogRequest<BlogCommentPage>(`/posts/${encodeURIComponent(postId)}/comments${after ? `?after=${encodeURIComponent(after)}` : ''}`);

/** parentId 를 주면 그 댓글에 다는 답글. 로그인한 회원만 */
export const createBlogComment = (postId: string, body: string, parentId?: string) =>
  blogRequest<{ comment: BlogComment }>(`/posts/${encodeURIComponent(postId)}/comments`, { method: 'POST', body: { body, ...(parentId ? { parentId } : {}) } });

export const updateBlogComment = (id: string, body: string) =>
  blogRequest<{ comment: BlogComment }>(`/comments/${encodeURIComponent(id)}`, { method: 'PATCH', body: { body } });

/** 내 댓글, 또는 주인장이면 누구 댓글이든 */
export const deleteBlogComment = (id: string) => blogRequest(`/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
