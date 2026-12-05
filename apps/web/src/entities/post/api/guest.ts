import { serverGet } from '@shared/api';
import type { Post, PostPage, PostSummary } from '../model/types';

// 서버에서만 부름(글 페이지 미리보기 정보, 사이트맵). 로그인 안 한 손님이 보는 모양 그대로 받음

export const getPostAsGuest = (id: string) => serverGet<Post>(`/community/posts/${encodeURIComponent(id)}`);

/** 피드 글을 최신순으로 limit 개까지 */
export async function listPostsAsGuest(limit: number): Promise<PostSummary[]> {
  const posts: PostSummary[] = [];
  let before: string | null = null;
  do {
    const query: string = before ? `?${new URLSearchParams({ before })}` : '';
    const result = await serverGet<PostPage>(`/community/posts${query}`);
    if (!result.ok) break;
    posts.push(...result.data.posts);
    before = result.data.nextCursor;
  } while (before && posts.length < limit);
  return posts.slice(0, limit);
}
