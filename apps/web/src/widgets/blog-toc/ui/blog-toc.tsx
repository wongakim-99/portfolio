'use client';

import { useMemo, type MouseEvent } from 'react';
import type { BlogHeading } from '@entities/blog-post';
import { useActiveHeading, useHashHeading } from '../model/use-active-heading';
import './blog-toc.css';

// 블로그 글 목차. 넓은 화면은 종이 옆 책상에 붙어 따라오는 목차(BlogToc), 좁은 화면은 글 머리 아래 접는 목차(BlogTocInline)
// 어느 쪽을 보일지는 글 화면 배치(views/blog-post)가 화면 폭으로 정함

interface TocProps {
  headings: BlogHeading[];
}

// 목차를 누르면 그 제목으로 옮기고 주소에 #h-... 를 남김. 뒤로 가기 기록은 쌓지 않음
// 부드럽게 옮기기와 움직임 줄이기 설정, 화면 위 여백은 html 스타일(shared/styles/base.css)을 그대로 따름
// Cmd 클릭, 휠 클릭은 링크대로 새 탭에서 열리게 둠
function jumpTo(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ block: 'start' });
  window.history.replaceState(null, '', `#${id}`);
  // 키보드로 읽는 사람이 다음 Tab 을 그 제목부터 이어 가게 초점도 옮김
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

function TocList({ headings, active = -1 }: TocProps & { active?: number }) {
  // 글에서 가장 큰 제목을 첫 단으로. ## 부터 쓴 글도 들여쓰기 없이 시작함
  const top = Math.min(...headings.map((heading) => heading.depth));
  return (
    <ol className="blog-toc-list">
      {headings.map((heading, index) => (
        <li key={heading.id} className={`is-level-${heading.depth - top}`}>
          <a href={`#${heading.id}`} aria-current={index === active ? 'true' : undefined} onClick={(event) => jumpTo(event, heading.id)}>
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** 종이 옆 책상에 놓인 목차. 지금 읽는 제목에 표시가 따라감 */
export function BlogToc({ headings }: TocProps) {
  const ids = useMemo(() => headings.map((heading) => heading.id), [headings]);
  const active = useActiveHeading(ids);
  useHashHeading(ids);
  return (
    <nav className="blog-toc" aria-label="목차">
      <p className="blog-toc-title">목차</p>
      <TocList headings={headings} active={active} />
    </nav>
  );
}

/** 좁은 화면에서 글 머리 아래에 접어 둔 목차 */
export function BlogTocInline({ headings }: TocProps) {
  return (
    <details className="blog-toc-inline">
      <summary>
        목차 <span className="blog-toc-count">{headings.length}</span>
      </summary>
      <nav aria-label="목차">
        <TocList headings={headings} />
      </nav>
    </details>
  );
}
