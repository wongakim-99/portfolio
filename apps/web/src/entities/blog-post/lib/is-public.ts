import type { BlogPostSummary } from '../model/types';

/** 누구나 본문까지 읽는 글. 검색, RSS, 사이트맵, 링크 미리보기 그림에 내보내는 글은 이것뿐 */
export const isPublicPost = (post: Pick<BlogPostSummary, 'visibility' | 'locked'>) => post.visibility === 'public' && !post.locked;
