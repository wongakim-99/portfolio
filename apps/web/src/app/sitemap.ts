import type { MetadataRoute } from 'next';
import { listPublicBlogPosts } from '@entities/blog-post';
import { portfolio } from '@entities/portfolio';
import { listPostsAsGuest } from '@entities/post';
import { routes } from '@shared/config';

// 검색 엔진에 알리는 페이지 목록 (/sitemap.xml). 서치 콘솔, 서치어드바이저에 이 주소를 제출함
// 글은 요청 때마다 API 에서 받음. 빌드할 때는 API 가 없어서 미리 만들어 두지 않음
export const dynamic = 'force-dynamic';

// 사이트맵 한 장의 한도(5만)보다 한참 적게. 넘으면 그때 나눔
const MAX_POSTS = 1000;
// 한 번 만들 때 API 목록을 여러 쪽(글이 많으면 백 번 넘게) 부름. 거듭 불러 API 와 DB 를 괴롭히지 못하게
// 만든 것을 10분 동안 그대로 돌려줌. 같은 때 들어온 요청도 한 번만 만듦 (2026-12-11 점검)
const CACHE_MS = 10 * 60_000;
let cached: { at: number; sitemap: Promise<MetadataRoute.Sitemap> } | null = null;

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = Date.now();
  if (!cached || now - cached.at > CACHE_MS) {
    const fresh = build();
    cached = { at: now, sitemap: fresh };
    // 만들다 실패하면 다음 요청이 다시 만들게 비움
    fresh.catch(() => {
      if (cached?.sitemap === fresh) cached = null;
    });
  }
  return cached.sitemap;
}

async function build(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${portfolio.siteUrl}${path === '/' ? '' : path}`;
  // 잠긴 블로그 글과 회원 페이지는 검색에 올리지 않으므로 넣지 않음
  const [blogPosts, feedPosts] = await Promise.all([listPublicBlogPosts(MAX_POSTS), listPostsAsGuest(MAX_POSTS)]);
  return [
    { url: url(routes.home) },
    { url: url(routes.portfolio) },
    { url: url(routes.blog), lastModified: blogPosts[0]?.updatedAt },
    { url: url(routes.feed), lastModified: feedPosts[0]?.createdAt },
    ...blogPosts.map((post) => ({ url: url(routes.blogPost(post.id)), lastModified: post.updatedAt })),
    ...feedPosts.map((post) => ({ url: url(routes.post(post.id)), lastModified: post.updatedAt })),
  ];
}
