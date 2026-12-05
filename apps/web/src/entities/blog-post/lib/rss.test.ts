import { describe, expect, it } from 'vitest';
import type { BlogPostSummary } from '../model/types';
import { blogRss } from './rss';

const post = (patch: Partial<BlogPostSummary>): BlogPostSummary => ({
  id: 'a1', title: '제목', visibility: 'public', locked: false, tags: [], cover: null, room: null,
  excerpt: '첫 문단', readMinutes: 1, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z', ...patch,
});

describe('블로그 RSS', () => {
  it('글마다 주소, 날짜, 설명, 태그를 넣음', () => {
    const xml = blogRss([post({ tags: ['홈서버'] })], 'https://gawondev.com', '김가원');
    expect(xml).toContain('<link>https://gawondev.com/blog/posts/a1</link>');
    expect(xml).toContain('<pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('<description>첫 문단</description>');
    expect(xml).toContain('<category>홈서버</category>');
    expect(xml).toContain('<lastBuildDate>Wed, 02 Dec 2026 00:00:00 GMT</lastBuildDate>');
  });

  it('제목과 설명 속 XML 기호를 글자로 바꿈', () => {
    const xml = blogRss([post({ title: 'A & B <script>', excerpt: '"따옴표"' })], 'https://gawondev.com', '김가원');
    expect(xml).toContain('<title>A &amp; B &lt;script&gt;</title>');
    expect(xml).toContain('<description>&quot;따옴표&quot;</description>');
    expect(xml).not.toContain('<script>');
  });

  it('글이 없어도 빈 채널을 만듦', () => {
    const xml = blogRss([], 'https://gawondev.com', '김가원');
    expect(xml).toContain('<channel>');
    expect(xml).not.toContain('<item>');
  });
});
