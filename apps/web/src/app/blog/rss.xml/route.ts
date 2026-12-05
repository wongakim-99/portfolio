import { blogRss, listPublicBlogPosts } from '@entities/blog-post';
import { portfolio } from '@entities/portfolio';

// 블로그 RSS (/blog/rss.xml). 최근 공개 글만. 빌드할 때는 API 가 없어서 요청 때마다 만듦
export const dynamic = 'force-dynamic';

const FEED_SIZE = 20;

export async function GET() {
  const posts = await listPublicBlogPosts(FEED_SIZE);
  return new Response(blogRss(posts, portfolio.siteUrl, portfolio.name), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
