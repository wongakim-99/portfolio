// 페이지 주소. 링크와 이동은 모두 여기서 만들어서 주소를 바꿀 때 한곳만 고치면 되게 함
export const routes = {
  home: '/',
  portfolio: '/portfolio',
  feed: '/feed',
  admin: '/feed/admin',
  post: (id: string) => `/feed/posts/${encodeURIComponent(id)}`,
  editPost: (id: string) => `/feed/posts/${encodeURIComponent(id)}/edit`,
  user: (id: string) => `/feed/users/${encodeURIComponent(id)}`,
  blog: '/blog',
  /** 그 태그가 붙은 블로그 글만 */
  blogTag: (tag: string) => `/blog?${new URLSearchParams({ tag })}`,
  /** 방, 태그, 검색어, 공개 범위로 거른 블로그 목록. view 가 board 면 코르크판 보기. 빈 값은 주소에서 뺌 */
  blogList: ({ room, tag, q, visibility, view, page }: { room?: string | null; tag?: string | null; q?: string | null; visibility?: string | null; view?: string | null; page?: number | null }) => {
    const params = new URLSearchParams();
    if (room) params.set('room', room);
    if (tag) params.set('tag', tag);
    if (q) params.set('q', q);
    if (visibility) params.set('visibility', visibility);
    if (view === 'board') params.set('view', 'board');
    // 첫 쪽은 주소에 남기지 않음. 거르기를 바꾸는 링크는 page 를 넘기지 않아 첫 쪽으로 돌아감
    if (page && page > 1) params.set('page', String(page));
    return params.size ? `/blog?${params}` : '/blog';
  },
  blogWrite: '/blog/write',
  blogPost: (id: string) => `/blog/posts/${encodeURIComponent(id)}`,
  /** 블로그 글 링크 미리보기 그림. v 는 글을 고친 시각이라 제목을 바꾸면 주소가 달라져 카카오톡 같은 곳이 새 그림을 받아 감 */
  blogPostCard: (id: string, updatedAt: string) => `/blog/posts/${encodeURIComponent(id)}/card.png?${new URLSearchParams({ v: String(Date.parse(updatedAt)) })}`,
  editBlogPost: (id: string) => `/blog/posts/${encodeURIComponent(id)}/edit`,
  /** 관리실의 블로그 열람 요청 칸 */
  blogRequests: '/feed/admin#blog-requests',
  /** 관리실의 블로그 방 칸 */
  blogRooms: '/feed/admin#blog-rooms',
} as const;
