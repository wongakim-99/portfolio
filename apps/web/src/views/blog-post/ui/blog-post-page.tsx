'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { routes } from '@shared/config';
import { cx, formatDate, useDocumentTitle } from '@shared/lib';
import { BackLink, FormStatus, NO_STATUS, Sheet, type Status } from '@shared/ui';
import { BlogLock } from '@widgets/blog-lock';
import { CommentThread, blogCommentSource } from '@widgets/comment-thread';
import { BlogOwnerCard } from '@widgets/blog-sidebar';
import { BlogToc, BlogTocInline } from '@widgets/blog-toc';
import { BlogPostActions } from '@features/manage-blog-post';
import {
  BlogMarkdown, blogHeadings, getBlogPost, getBlogSummary, RoomLabel, TagList, useReadBeacon, VisibilityStamp, type BlogPost, type BlogSummary,
} from '@entities/blog-post';
import { useSession } from '@entities/user';
import { BlogPostSkeleton } from './blog-post-loading';
import './blog-post-page.css';

// 제목이 이보다 적은 글은 목차를 두지 않음. 제목 하나짜리 목차는 쓸모가 없음
const TOC_MIN = 2;

/** initial 은 서버가 손님 모양으로 미리 받은 공개 글. 검색 로봇이 받는 HTML 에 본문이 들어가고, 로그인 확인 뒤 다시 받아 바꿈 */
export function BlogPostPage({ postId, initial = null }: { postId: string; initial?: BlogPost | null }) {
  const { user, ready, can } = useSession();
  const userId = user?.id ?? null;
  const [post, setPost] = useState<BlogPost | null>(initial);
  const [missing, setMissing] = useState(false);
  const [owner, setOwner] = useState<BlogSummary['owner']>(null);
  const [status, setStatus] = useState<Status>(NO_STATUS);
  // 댓글 칸의 남기기, 고치기 결과는 글 머리 결과와 따로 보여 줌
  const [commentStatus, setCommentStatus] = useState<Status>(NO_STATUS);
  useDocumentTitle(post ? `${post.title} | 김가원 블로그` : null);

  // 누가 보느냐에 따라 본문이 열리거나 잠기므로 로그인 확인이 끝난 뒤, 로그인이 바뀔 때마다 다시 받음
  useEffect(() => {
    if (!ready) return;
    let active = true;
    getBlogPost(postId).then(
      (value) => {
        if (!active) return;
        setPost(value);
        setMissing(false);
      },
      () => active && setMissing(true),
    );
    return () => {
      active = false;
    };
  }, [postId, ready, userId]);

  // 글쓴이 이름과 글 끝의 소개 카드. 못 받으면 빼고 보여 줌
  useEffect(() => {
    let active = true;
    getBlogSummary().then((value) => active && setOwner(value.owner), () => {});
    return () => {
      active = false;
    };
  }, []);

  // 조회수 신호. 표가 온 글에서만 열어 봄과 끝까지 읽음(본문 끝 표식이 보였을 때)을 알림
  const bodyEnd = useRef<HTMLDivElement>(null);
  useReadBeacon(postId, missing ? null : (post?.readTicket ?? null), bodyEnd);

  // 목차는 읽을 수 있는 본문의 제목으로. 서버에서 미리 그릴 때도 같이 그려서, 목차가 늦게 끼어들며 본문을 밀어내지 않음
  const readable = post && !post.locked && !missing ? post.body : null;
  const headings = useMemo(() => (readable ? blogHeadings(readable) : []), [readable]);
  const hasToc = headings.length >= TOC_MIN;

  const edited = post && post.updatedAt.slice(0, 10) !== post.createdAt.slice(0, 10);
  return (
    <div className={cx('blog-post-layout', hasToc && 'has-toc')}>
      {hasToc && <BlogToc headings={headings} />}
      <Sheet as="article" className="blog-article">
        <BackLink href={routes.blog}>블로그</BackLink>
        {/* 따로 고른 표지만 맨 위에. 본문 첫 사진이 썸네일인 글은 본문에 이미 있으니 겹쳐 두지 않음 */}
        {post?.coverFile && post.cover && !missing && (
          <span className="blog-article-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.cover} alt="" decoding="async" />
          </span>
        )}
        {/* 로그인 확인과 글 받기가 끝나기 전에는 빈 종이 대신 연필로 그어 둔 자리를 보여 줌 */}
        {!post && !missing && <BlogPostSkeleton />}
        {(post || missing) && (
          <header className="blog-article-head">
            <h1>{missing ? '글을 찾을 수 없습니다' : post?.title}</h1>
            {post && !missing && (
              <>
                <div className="blog-article-meta">
                  <p>
                    <RoomLabel room={post.room} />
                    {owner && <b>{owner.name}</b>}
                    <span>{formatDate(post.createdAt)}</span>
                    {edited && <span>{formatDate(post.updatedAt)} 고침</span>}
                    {post.readMinutes && <span>{post.readMinutes}분 읽기</span>}
                    {post.reads && (
                      <span title="방문자 하나당 한 번 센 수예요. 주인장에게만 보여요">
                        {post.reads.opened.toLocaleString('ko-KR')}명 열어 봄, {post.reads.finished.toLocaleString('ko-KR')}명 끝까지 읽음
                      </span>
                    )}
                    <VisibilityStamp visibility={post.visibility} locked={post.locked} />
                  </p>
                  <BlogPostActions postId={post.id} onStatus={setStatus} />
                </div>
                <TagList tags={post.tags} />
              </>
            )}
          </header>
        )}
        {missing ? (
          <div className="blog-article-body">지워졌거나 지금은 읽을 수 없는 글입니다.</div>
        ) : post?.locked ? (
          <BlogLock postId={post.id} request={post.request} onRequested={(request) => setPost((value) => value && { ...value, request })} />
        ) : (
          post && (
            <>
              {hasToc && <BlogTocInline headings={headings} />}
              <div className="blog-article-body">
                {post.body && <BlogMarkdown source={post.body} videos={post.videos} />}
                {/* 끝까지 읽음 표식. 화면에 들어오면 본문 끝까지 내려온 것 */}
                <div ref={bodyEnd} aria-hidden="true" />
              </div>
            </>
          )
        )}
        <FormStatus status={status} />
        {owner && post && !missing && (
          <footer className="blog-article-foot">
            <BlogOwnerCard owner={owner} />
          </footer>
        )}
        {/* 글을 읽을 수 있을 때만 댓글. 잠긴 글은 허락받은 뒤에 보임 */}
        {post && !post.locked && !missing && (
          <div className="blog-article-comments">
            <CommentThread
              source={blogCommentSource(post.id, { canModerate: can('blog:write') })}
              postAuthorId={post.authorId}
              status={commentStatus}
              onStatus={setCommentStatus}
            />
          </div>
        )}
      </Sheet>
    </div>
  );
}
