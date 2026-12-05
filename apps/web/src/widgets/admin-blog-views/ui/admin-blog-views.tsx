'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@shared/api';
import { routes } from '@shared/config';
import { formatDate } from '@shared/lib';
import { getBlogReadStats, VISIBILITY_LABEL, type BlogReadStats } from '@entities/blog-post';
import { ReadChart } from './read-chart';
import './admin-blog-views.css';

/** 관리실 '글 조회수'. 글마다 열어 본 사람과 끝까지 읽은 사람, 최근 30일 날짜별 수. 권한(blog:write)이 있을 때만 보임 */
export function AdminBlogViews() {
  const [stats, setStats] = useState<BlogReadStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      getBlogReadStats().then(
        (data) => {
          setStats(data);
          setError(null);
        },
        (reason) => setError(errorMessage(reason)),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const recent = stats?.daily.reduce((sum, day) => sum + day.opened, 0) ?? 0;

  return (
    <section className="admin-block blog-views" aria-labelledby="blog-views-title">
      <div className="community-section-head">
        <h3 id="blog-views-title">글 조회수</h3>
        <button type="button" className="blog-views-reload" onClick={() => load()}>
          새로 고침
        </button>
      </div>
      <p className="blog-views-lead">
        글을 열고 손을 움직이며 5초 넘게 머문 사람은 <b>열어 봄</b>, 글 끝까지 내려가고 읽는 시간의 1/4 이상 머문 사람은 <b>끝까지 읽음</b>으로 글마다 한 번씩 세요.
        머문 시간은 서버가 다시 재고, 봇과 자동화 브라우저, 막힌 주소, 집과 tailnet, 주인장 계정은 세지 않아요.
      </p>
      {error && <p className="community-empty">{error}</p>}
      {stats && (
        <>
          {recent > 0 ? <ReadChart daily={stats.daily} /> : <p className="blog-views-empty blog-views-gap">최근 30일에 센 기록이 아직 없어요.</p>}
          {stats.posts.length ? (
            <div className="blog-views-wrap">
              <table className="blog-views-table">
                <thead>
                  <tr>
                    <th scope="col">글</th>
                    <th scope="col">공개 범위</th>
                    <th scope="col">올린 날</th>
                    <th scope="col">열어 봄</th>
                    <th scope="col">끝까지</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.posts.map((post) => (
                    <tr key={post.id}>
                      <td className="blog-views-title">
                        <Link href={routes.blogPost(post.id)}>{post.title}</Link>
                      </td>
                      <td>{VISIBILITY_LABEL[post.visibility]}</td>
                      <td>{formatDate(post.createdAt)}</td>
                      <td className="blog-views-count">{post.opened.toLocaleString('ko-KR')}명</td>
                      <td className="blog-views-count is-finish">{post.finished.toLocaleString('ko-KR')}명</td>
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
