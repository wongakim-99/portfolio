import type { Metadata } from 'next';
import { PostPage } from '@views/post';
import { getPostAsGuest } from '@entities/post';
import { OPEN_GRAPH, routes } from '@shared/config';
import { clipText } from '@shared/lib';

// 검색 로봇과 링크 미리보기가 받는 HTML 에 글마다 제목, 설명, 첫 사진을 넣음. 본문은 화면이 받아 그림
export async function generateMetadata({ params }: PageProps<'/feed/posts/[postId]'>): Promise<Metadata> {
  const { postId } = await params;
  const result = await getPostAsGuest(postId);
  if (!result.ok) {
    // 지워진 글이면 검색에서 뺌. API 가 잠깐 안 될 때(0, 5xx)는 피드 기본 정보만 둠
    return result.status >= 400 && result.status < 500 ? { title: '글을 찾을 수 없습니다', robots: { index: false } } : {};
  }
  const post = result.data;
  // 화면이 바꿔 다는 탭 제목(useDocumentTitle)과 같은 모양
  const heading = post.title || clipText(post.body, 30) || `${post.authorName} 님의 사진`;
  const description = clipText(post.body, 150) || `${post.authorName} 님이 피드에 남긴 글`;
  const path = routes.post(post.id);
  return {
    title: { absolute: `${heading} | 김가원 피드` },
    description,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH,
      type: 'article',
      url: path,
      title: heading,
      description,
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      images: post.photos[0] ? [post.photos[0].url] : OPEN_GRAPH.images,
    },
  };
}

export default async function Page({ params }: PageProps<'/feed/posts/[postId]'>) {
  const { postId } = await params;
  // 다른 글로 옮겨 가면 상태를 처음부터 다시 받도록 글마다 새로 그림
  return <PostPage key={postId} postId={postId} />;
}
