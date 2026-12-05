'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FormStatus, type Status } from '@shared/ui';
import { CommentForm } from '@features/write-comment';
import type { Comment } from '@entities/comment';
import { useSession } from '@entities/user';
import type { CommentSource } from '../model/source';
import { CommentItem } from './comment-item';
import './comment-thread.css';

interface CommentThreadProps {
  /** 피드 글이면 feedCommentSource, 블로그 글이면 blogCommentSource */
  source: CommentSource;
  postAuthorId: string;
  /** 답글을 달거나 지우면 글 머리의 답글 수를 같이 바꿈 */
  onCountChange?: (delta: number) => void;
  /** 글 머리의 수정, 삭제 결과도 이 칸 아래에 보여 줌 */
  status: Status;
  onStatus: (status: Status) => void;
}

/**
 * 글 아래 답글 타래. 글에 바로 단 답글마다 한 타래이고, 그 답글에 단 답글은 타래 안에 들여 씀 (한 단계만)
 * 맨 위 칸은 글에 다는 답글, 답글마다 '답글' 을 누르면 그 타래 끝에 작은 칸이 열림. 블로그는 같은 타래를 '댓글' 로 부름
 */
export function CommentThread({ source, postAuthorId, onCountChange, status, onStatus }: CommentThreadProps) {
  const { user, requestLogin } = useSession();
  const [comments, setComments] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  /** 답글 칸을 연 답글 */
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  // 화면이 그릴 때마다 새 source 를 넘겨도 key 가 같으면 다시 받지 않게, 최신 것을 ref 로 들고 있음
  const latest = useRef(source);
  useLayoutEffect(() => {
    latest.current = source;
  });
  const { key, noun } = source;

  // 처음부터 다시 받거나(after 없음) 마지막 답글 뒤를 이어 받음. 로그인이 바뀌면 좋아요 표시가 달라서 다시 받음
  const viewer = user?.id ?? null;
  const load = useCallback(
    (after: string | null) =>
      latest.current.list(after).then(
        (page) => {
          setComments((prev) => (after ? [...prev, ...page.comments] : page.comments));
          setCursor(page.nextCursor);
          setLoaded(true);
        },
        () => onStatus({ message: `${latest.current.noun}을 불러오지 못했습니다. 다시 시도해 주세요.`, tone: 'error' }),
      ),
    // key 가 바뀌면(다른 글) 처음부터 다시 받음
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, onStatus],
  );

  useEffect(() => {
    load(null);
  }, [load, viewer]);

  // 오래된 순서대로 받은 답글을 타래로 묶음. 첫 답글을 아직 못 받은 답글은 따로 한 타래로 둠
  const threads = useMemo(() => {
    const roots = new Set(comments.filter((comment) => !comment.parentId).map((comment) => comment.id));
    const children = new Map<string, Comment[]>();
    for (const comment of comments) {
      if (comment.parentId && roots.has(comment.parentId)) children.set(comment.parentId, [...(children.get(comment.parentId) ?? []), comment]);
    }
    return comments
      .filter((comment) => !comment.parentId || !roots.has(comment.parentId))
      .map((root) => ({ root, replies: children.get(root.id) ?? [] }));
  }, [comments]);

  const added = (comment: Comment) => {
    setComments((list) => [...list, comment]);
    setReplyTo(null);
    onCountChange?.(1);
  };

  const removed = (comment: Comment) => {
    const gone = new Set([comment.id, ...(comment.parentId ? [] : comments.filter((item) => item.parentId === comment.id).map((item) => item.id))]);
    setComments((list) => list.filter((item) => !gone.has(item.id)));
    onCountChange?.(-gone.size);
  };

  const item = (comment: Comment) => (
    <CommentItem
      key={`${viewer}-${comment.id}`}
      comment={comment}
      source={source}
      postAuthorId={postAuthorId}
      onChanged={(next) => setComments((list) => list.map((value) => (value.id === next.id ? next : value)))}
      onDeleted={() => removed(comment)}
      onReply={() => setReplyTo(comment)}
      onStatus={onStatus}
    />
  );

  return (
    <section className="community-comments" aria-labelledby="comments-title">
      <h3 id="comments-title">{noun}</h3>
      {user ? (
        <CommentForm noun={noun} create={source.create} onStatus={onStatus} onCreated={added} />
      ) : (
        <p className="community-empty">
          {noun}을 쓰려면 로그인해 주세요.{' '}
          <button className="text-btn" type="button" onClick={() => requestLogin()}>
            로그인 / 가입
          </button>
        </p>
      )}
      <FormStatus status={status} />
      <div className="comment-list" aria-live="polite">
        {loaded && !comments.length && (
          <p className="community-empty">
            아직 {noun}이 없습니다. 첫 {noun}을 남겨 주세요.
          </p>
        )}
        {threads.map(({ root, replies }) => {
          const open = replyTo && (replyTo.id === root.id || replyTo.parentId === root.id);
          return (
            <div key={root.id} className="comment-thread" data-replies={replies.length > 0 || open || undefined}>
              {item(root)}
              {(replies.length > 0 || open) && (
                <div className="comment-replies">
                  {replies.map(item)}
                  {open && (
                    <CommentForm
                      key={replyTo.id}
                      noun={noun}
                      create={source.create}
                      parent={{ id: replyTo.id, authorName: replyTo.authorName }}
                      onStatus={onStatus}
                      onCreated={added}
                      onCancel={() => setReplyTo(null)}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {cursor && (
        <button className="text-btn community-more" type="button" onClick={() => load(cursor)}>
          {noun} 더 보기
        </button>
      )}
    </section>
  );
}
