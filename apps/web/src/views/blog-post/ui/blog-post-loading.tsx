import type { CSSProperties } from 'react';
import { routes } from '@shared/config';
import { BackLink, Sheet } from '@shared/ui';

// 본문 줄 길이. 문단 사이는 0 으로 비워 둠. 매번 같은 모양이라 서버와 브라우저가 어긋나지 않음
const LINES = [100, 97, 99, 86, 0, 98, 94, 100, 71, 0, 96, 89];

/** 글을 받는 동안 종이 위에 연필로 옅게 긋는 제목, 날짜, 본문 줄과 손글씨 한 줄. 줄은 위에서부터 차례로 그어짐 (--i 순서) */
export function BlogPostSkeleton() {
  return (
    <div className="blog-article-loading" role="status" aria-label="글을 불러오는 중">
      <p className="hand blog-article-loading-note" aria-hidden="true">
        글을 펼치는 중이에요
      </p>
      <div className="blog-article-loading-head" aria-hidden="true">
        <span className="blog-skel is-title" style={{ width: '74%', '--i': 0 } as CSSProperties} />
        <span className="blog-skel is-title" style={{ width: '46%', '--i': 1 } as CSSProperties} />
        <span className="blog-article-loading-meta">
          <span className="blog-skel is-chip" style={{ width: 58 }} />
          <span className="blog-skel is-chip" style={{ width: 84 }} />
          <span className="blog-skel is-chip" style={{ width: 52 }} />
        </span>
      </div>
      <div className="blog-article-loading-body" aria-hidden="true">
        {LINES.map((width, index) =>
          width ? (
            <span key={index} className="blog-skel is-line" style={{ width: `${width}%`, '--i': index + 2 } as CSSProperties} />
          ) : (
            <span key={index} className="blog-article-loading-gap" />
          ),
        )}
      </div>
    </div>
  );
}

/** 글 주소로 넘어가는 동안(app 의 loading.tsx) 보이는 종이 한 장 */
export function BlogPostLoading() {
  return (
    <Sheet as="article" className="blog-article">
      <BackLink href={routes.blog}>블로그</BackLink>
      <BlogPostSkeleton />
    </Sheet>
  );
}
