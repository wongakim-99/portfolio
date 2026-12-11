import { serverGet } from '@shared/api';
import { isPublicPost } from '../lib/is-public';
import type { BlogPost, BlogPostPage, BlogPostSummary } from '../model/types';

// 서버에서만 부름(글 페이지 미리 그리기, 사이트맵, RSS). 로그인 안 한 손님이 보는 모양 그대로 받음

export const getBlogPostAsGuest = (id: string) => serverGet<BlogPost>(`/blog/posts/${encodeURIComponent(id)}`);

/** 누구나 읽는 공개 글을 최신순으로 limit 개까지. 잠긴 글(허락받은 사람만)은 검색에 내보내지 않으므로 뺌 */
export async function listPublicBlogPosts(limit: number): Promise<BlogPostSummary[]> {
  const posts: BlogPostSummary[] = [];
  let before: string | null = null;
  do {
    const query: string = before ? `?${new URLSearchParams({ before })}` : '';
    const result = await serverGet<BlogPostPage>(`/blog/posts${query}`);
    if (!result.ok) break;
    posts.push(...result.data.posts.filter(isPublicPost));
    before = result.data.nextCursor;
  } while (before && posts.length < limit);
  return posts.slice(0, limit);
}
