import Link from 'next/link';
import { cx } from '@shared/lib';

interface PaginationProps {
  page: number;
  pages: number;
  /** 그 쪽으로 가는 주소 */
  href: (page: number) => string;
}

/** 보여 줄 쪽 번호. 일곱 쪽까지는 다, 그보다 많으면 처음, 끝, 지금 쪽 앞뒤만 두고 사이는 줄임표 */
export function pageItems(page: number, pages: number): (number | 'gap')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const near = [page - 1, page, page + 1].filter((n) => n > 1 && n < pages);
  const items: (number | 'gap')[] = [1];
  if (near[0]! > 2) items.push('gap');
  items.push(...near);
  if (near[near.length - 1]! < pages - 1) items.push('gap');
  items.push(pages);
  return items;
}

/** 글 목록 아래 쪽 번호. 지금 쪽은 라벨 테이프, 나머지는 종이 탭 */
export function Pagination({ page, pages, href }: PaginationProps) {
  return (
    <nav className="blog-pages" aria-label="글 목록 쪽">
      {page > 1 ? (
        <Link className="blog-pages-step" href={href(page - 1)} scroll={false} rel="prev">
          ‹ 이전
        </Link>
      ) : (
        <span className="blog-pages-step is-off" aria-hidden="true">
          ‹ 이전
        </span>
      )}
      <ol>
        {pageItems(page, pages).map((item, index) =>
          item === 'gap' ? (
            <li key={`gap-${index}`} className="blog-pages-gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                className={cx('blog-pages-num', item === page && 'is-current')}
                href={href(item)}
                scroll={false}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`${item}쪽`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>
      {page < pages ? (
        <Link className="blog-pages-step" href={href(page + 1)} scroll={false} rel="next">
          다음 ›
        </Link>
      ) : (
        <span className="blog-pages-step is-off" aria-hidden="true">
          다음 ›
        </span>
      )}
    </nav>
  );
}
