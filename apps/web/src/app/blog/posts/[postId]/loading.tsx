import { BlogPostLoading } from '@views/blog-post';

// 다른 글이나 목록에서 넘어오는 동안 빈 화면 대신 글 종이 모양을 먼저 보여 줌
export default function Loading() {
  return <BlogPostLoading />;
}
