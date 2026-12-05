'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@shared/api';
import { routes } from '@shared/config';
import { formatDate } from '@shared/lib';
import { getBlogViews, VISIBILITY_LABEL, type BlogViewStat } from '@entities/blog-post';
import './admin-blog-views.css';

/** 관리실 '글 조회수'. 글마다 읽은 사람 수를 많은 순으로. 권한(blog:write)이 있을 때만 보임 */
export function AdminBlogViews() {
  const [posts, setPosts] = useState<BlogViewStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      getBlogViews().then(
        (data) => {
          setPosts(data.posts);
          setError(null);
        },
        (reason) => setError(errorMessage(reason)),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const total = posts?.reduce((sum, post) => sum + post.views, 0) ?? 0;

  return (
    <section className="admin-block blog-views" aria-labelledby="blog-views-title">
      <div className="community-section-head">
        <h3 id="blog-views-title">글 조회수</h3>
        <button type="button" className="blog-views-reload" onClick={() => load()}>
          새로 고침
        </button>
      </div>
      <p className="blog-views-lead">
        글을 열고 5초 넘게 머문 사람을 글마다 IP 하나당 한 번 세요. 봇이라고 밝힌 것, 막힌 주소, 집과 tailnet, 주인장 계정은 세지 않아요. 이 칸을 만든 뒤부터 센 수예요.
      </p>
      {error && <p className="community-empty">{error}</p>}
      {posts && (
        <>
          {/* 글마다 센 수를 더한 값이라 같은 사람이 두 글을 읽으면 두 번 들어감. 사람 수가 아니라 읽힌 횟수로 적음 */}
          <p className="blog-views-total">
            글마다 센 수를 더하면 <b>{total.toLocaleString('ko-KR')}</b>번 읽혔어요
          </p>
          {posts.length ? (
            <div className="blog-views-wrap">
              <table className="blog-views-table">
                <thead>
                  <tr>
                    <th scope="col">글</th>
                    <th scope="col">공개 범위</th>
                    <th scope="col">올린 날</th>
                    <th scope="col">읽은 사람</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post.id}>
                      <td className="blog-views-title">
                        <Link href={routes.blogPost(post.id)}>{post.title}</Link>
                      </td>
                      <td>{VISIBILITY_LABEL[post.visibility]}</td>
                      <td>{formatDate(post.createdAt)}</td>
                      <td className="blog-views-count">{post.views.toLocaleString('ko-KR')}명</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="blog-views-empty">아직 올린 글이 없어요.</p>
          )}
        </>
      )}
    </section>
  );
}
