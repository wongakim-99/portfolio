import type { Metadata } from 'next';
import { cache } from 'react';
import { BlogPostPage } from '@views/blog-post';
import { getBlogPostAsGuest, isPublicPost, SHARE_CARD_SIZE, type BlogPost } from '@entities/blog-post';
import { personLd, portfolio } from '@entities/portfolio';
import { OPEN_GRAPH, routes } from '@shared/config';
import { clipText } from '@shared/lib';
import { JsonLd } from '@shared/ui';

// 검색 로봇과 링크 미리보기가 받는 HTML 에 글마다 제목, 설명, 본문을 넣음
// 로그인 안 한 손님 모양으로 받으므로 나만 보기 글은 404, 잠긴 글은 본문 없이 옴. 메타데이터와 페이지가 한 번만 받게 묶음
const loadPost = cache(getBlogPostAsGuest);

const describe = (post: BlogPost) => clipText(post.excerpt ?? '', 150) || `${post.title}. 김가원의 블로그 글`;

/** 링크 미리보기 그림. 고른 표지(없으면 본문 첫 사진)가 있으면 그 사진, 없으면 글 제목을 종이에 쓴 그림(card.png) */
const shareImage = (post: BlogPost) =>
  post.cover ? { url: post.cover } : { url: routes.blogPostCard(post.id, post.updatedAt), ...SHARE_CARD_SIZE, alt: `${post.title} | 김가원 블로그` };

export async function generateMetadata({ params }: PageProps<'/blog/posts/[postId]'>): Promise<Metadata> {
  const { postId } = await params;
  const result = await loadPost(postId);
  if (!result.ok) {
    // 없거나 나만 보기 글이면 검색에서 뺌. API 가 잠깐 안 될 때(0, 5xx)는 블로그 기본 정보만 두고 막지 않음
    return result.status >= 400 && result.status < 500 ? { title: '글을 찾을 수 없습니다', robots: { index: false } } : {};
  }
  const post = result.data;
  // 누구나 읽는 공개 글만 검색에 내보내고 서버에서 본문까지 그림. 잠긴 글은 제목만 보이는 빈 페이지라 검색에 올리지 않음
  if (!isPublicPost(post)) return { title: { absolute: `${post.title} | 김가원 블로그` }, robots: { index: false } };
  const path = routes.blogPost(post.id);
  const description = describe(post);
  return {
    // 화면이 바꿔 다는 탭 제목(useDocumentTitle)과 같은 모양
    title: { absolute: `${post.title} | 김가원 블로그` },
    description,
    keywords: post.tags,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH,
      type: 'article',
      url: path,
      title: post.title,
      description,
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [portfolio.name],
      tags: post.tags,
      images: [shareImage(post)],
    },
  };
}

export default async function Page({ params }: PageProps<'/blog/posts/[postId]'>) {
  const { postId } = await params;
  const result = await loadPost(postId);
  const initial = result.ok && isPublicPost(result.data) ? result.data : null;
  return (
    <>
      {initial && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: initial.title,
            description: describe(initial),
            datePublished: initial.createdAt,
            dateModified: initial.updatedAt,
            inLanguage: 'ko-KR',
            keywords: initial.tags.join(', '),
            image: new URL(shareImage(initial).url, portfolio.siteUrl).href,
            url: `${portfolio.siteUrl}${routes.blogPost(initial.id)}`,
            mainEntityOfPage: `${portfolio.siteUrl}${routes.blogPost(initial.id)}`,
            author: personLd,
          }}
        />
      )}
      {/* 다른 글로 옮겨 가면 상태를 처음부터 다시 받도록 글마다 새로 그림 */}
      <BlogPostPage key={postId} postId={postId} initial={initial} />
    </>
  );
}
