import type { BlogPostSummary } from '../model/types';

// 블로그 RSS 2.0. 구독기와 네이버 서치어드바이저(RSS 제출)가 새 글을 알아채게 함

const escapeXml = (text: string) =>
  text.replace(/[<>&'"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]!);

export function blogRss(posts: BlogPostSummary[], siteUrl: string, owner: string): string {
  const blogUrl = `${siteUrl}/blog`;
  const items = posts.map((post) => {
    const url = `${siteUrl}/blog/posts/${encodeURIComponent(post.id)}`;
    return [
      '<item>',
      `<title>${escapeXml(post.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<pubDate>${new Date(post.createdAt).toUTCString()}</pubDate>`,
      post.excerpt ? `<description>${escapeXml(post.excerpt)}</description>` : '',
      ...post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`),
      '</item>',
    ].join('');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    `<title>${escapeXml(`${owner} 블로그`)}</title>`,
    `<link>${blogUrl}</link>`,
    `<description>${escapeXml(`${owner}의 블로그`)}</description>`,
    '<language>ko</language>',
    `<atom:link href="${blogUrl}/rss.xml" rel="self" type="application/rss+xml"/>`,
    posts[0] ? `<lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>` : '',
    ...items,
    '</channel>',
    '</rss>',
  ].join('\n');
}
