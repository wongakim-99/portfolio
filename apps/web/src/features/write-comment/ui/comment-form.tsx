'use client';

import { useState, type FormEvent } from 'react';
import { errorMessage } from '@shared/api';
import { cx, formatCount } from '@shared/lib';
import type { Status } from '@shared/ui';
import { COMMENT_LIMITS, type Comment } from '@entities/comment';
import { Avatar, useSession } from '@entities/user';
import './comment-form.css';

interface CommentFormProps {
  /** 피드 글은 '답글', 블로그 글은 '댓글' */
  noun: '답글' | '댓글';
  /** 저장하고 만든 답글을 돌려줌. parentId 를 주면 그 답글에 다는 답글 */
  create: (body: string, parentId?: string) => Promise<Comment>;
  /** 답글에 다는 답글이면 그 답글과 글쓴이 이름 */
  parent?: { id: string; authorName: string };
  onCreated: (comment: Comment) => void;
  onCancel?: () => void;
  /** 답글 칸 아래 상태 문구는 글 머리의 수정, 삭제 결과와 같이 씀 */
  onStatus: (status: Status) => void;
}

/** 글에 다는 답글, 또는 답글에 다는 답글. 답글에 달 때는 타래 안에 작게 열림. 왼쪽에 내 사진을 두어 아래 답글 줄과 맞춤 */
export function CommentForm({ noun, create, parent, onCreated, onCancel, onStatus }: CommentFormProps) {
  const { user } = useSession();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const id = parent ? `reply-${parent.id}` : 'comment-body';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    setBusy(true);
    try {
      const comment = await create(body, parent?.id);
      setBody('');
      onStatus({ message: `${noun}을 남겼습니다.`, tone: 'ok' });
      onCreated(comment);
    } catch (error) {
      onStatus({ message: errorMessage(error), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={cx('comment-form', parent && 'is-reply')} onSubmit={submit}>
      {user && <Avatar person={user} />}
      <div className="comment-form-main">
        {/* 글에 다는 칸은 바로 위 '답글' 제목이 이름 구실을 해서 글자는 숨기고 화면 읽기 프로그램에만 알림 */}
        <label className={parent ? 'comment-form-to' : 'sr'} htmlFor={id}>
          {parent ? `${parent.authorName} 님에게 답글` : `${noun} 남기기`}
        </label>
        <textarea
          id={id}
          name="body"
          required
          minLength={COMMENT_LIMITS.min}
          maxLength={COMMENT_LIMITS.max}
          rows={parent ? 1 : 2}
          placeholder={parent ? '이어서 이야기해 주세요' : '생각을 나눠 주세요. 유튜브 링크를 넣으면 미리보기가 붙어요'}
          value={body}
          autoFocus={Boolean(parent)}
          onChange={(event) => setBody(event.target.value)}
        />
        <div className="comment-form-foot">
          <span className="comment-form-count">{formatCount(body.length, COMMENT_LIMITS.max)}</span>
          {onCancel && (
            <button className="text-btn" type="button" onClick={onCancel}>
              취소
            </button>
          )}
          <button className="tape" type="submit" disabled={busy}>
            {parent ? '답글 달기' : `${noun} 남기기`}
          </button>
        </div>
      </div>
    </form>
  );
}
