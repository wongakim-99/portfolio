'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { routes } from '@shared/config';
import { prefersReducedMotion } from '@shared/lib';
import { BlogCard, listBlogPosts, type BlogListQuery, type BlogPostSummary } from '@entities/blog-post';
import { useSession } from '@entities/user';
import { EmptyDesk } from './empty-desk';
import { Pagination } from './pagination';
import './blog-post-grid.css';

interface GridState {
  posts: BlogPostSummary[];
  total: number;
  pageSize: number;
  status: 'loading' | 'ready' | 'error';
}

// 카드는 한 쪽에 12장(API 의 POSTS_PER_PAGE). 거르기, 쪽, 로그인이 바뀌면 그 쪽을 다시 받음
export function BlogPostGrid({ query }: { query: BlogListQuery }) {
  const { user, ready } = useSession();
  const userId = user?.id ?? null;
  const { room = null, tag = null, q = null, visibility = null, page = null } = query;
  const current = page ?? 1;
  const filtered = Boolean(room || tag || q || visibility);
  // 무엇으로 걸렀는지에 맞춘 빈 목록 문장. 검색, 태그, 방, 공개 범위 순으로 봄
  const emptyText = q ? '찾는 글이 없어요.' : tag ? '이 태그가 붙은 글이 아직 없어요.' : room ? '이 방은 아직 비어 있어요.' : visibility ? '이 공개 범위의 글이 없어요.' : '아직 글이 없습니다.';
  const [state, setState] = useState<GridState>({ posts: [], total: 0, pageSize: 12, status: 'loading' });
  const top = useRef<HTMLElement>(null);
  const shownPage = useRef(current);

  const load = useCallback(
    () =>
      listBlogPosts({ page: current, room, tag, q, visibility }).then(
        (result) => setState({ posts: result.posts, total: result.total, pageSize: result.pageSize, status: 'ready' }),
        () => setState((prev) => ({ ...prev, status: 'error' })),
      ),
    [current, room, tag, q, visibility],
  );

  useEffect(() => {
    if (ready) load();
  }, [ready, userId, load]);

  // 쪽을 넘기면 목록 맨 위부터 보이게 올림. 처음 열 때와 거르기만 바꿀 때는 그대로 둠
  useEffect(() => {
    if (shownPage.current === current) return;
    shownPage.current = current;
    const box = top.current;
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, [current]);

  const { posts, total, pageSize, status } = state;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section ref={top} className="blog-grid-wrap" aria-label="글 목록" aria-busy={status === 'loading'}>
      {tag && (
        <p className="blog-filter-note">
          <b>#{tag}</b> 태그가 붙은 글
          <Link className="text-btn" href={routes.blogList({ room, q, visibility })} scroll={false}>
            태그 풀기
          </Link>
        </p>
      )}
      <div className="blog-grid" aria-live="polite">
        {posts.map((post) => (
          <BlogCard key={post.id} post={post} />
        ))}
      </div>
      {status === 'loading' && !posts.length && <p className="blog-grid-empty">글을 불러오는 중입니다.</p>}
      {status === 'ready' && !posts.length && current > 1 && total > 0 && (
        <p className="blog-grid-empty">
          이 쪽에는 글이 없어요.
          <Link className="text-btn" href={routes.blogList({ room, tag, q, visibility })} scroll={false}>
            첫 쪽으로
          </Link>
        </p>
      )}
      {status === 'ready' && !posts.length && !(current > 1 && total > 0) && (
        <div className="blog-grid-empty is-illustrated">
          <EmptyDesk />
          <p>
            {emptyText}
            {filtered && (
              <Link className="text-btn" href={routes.blog}>
                모든 글 보기
              </Link>
            )}
          </p>
        </div>
      )}
      {status === 'error' && (
        <p className="blog-grid-empty">
          지금은 글을 불러오지 못합니다. 잠시 뒤에 다시 시도해 주세요.
          <button
            className="text-btn"
            type="button"
            onClick={() => {
              setState((prev) => ({ ...prev, status: 'loading' }));
              load();
            }}
          >
            다시 시도
          </button>
        </p>
      )}
      {status === 'ready' && pages > 1 && (
        <Pagination page={Math.min(current, pages)} pages={pages} href={(next) => routes.blogList({ room, tag, q, visibility, page: next })} />
      )}
    </section>
  );
}
