import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { BlogShareCard, getBlogPostAsGuest, isPublicPost, SHARE_CARD_SIZE } from '@entities/blog-post';
import { portfolio } from '@entities/portfolio';
import { OG_IMAGE, routes } from '@shared/config';
import { formatDate } from '@shared/lib';

// 블로그 글 링크 미리보기 그림 (/blog/posts/<글_ID>/card.png, 1200x630)
// 표지를 따로 고르지 않은 공개 글의 og:image (page.tsx 의 generateMetadata). 카카오톡, 링크드인이 링크를 펼칠 때 받아 감
// 빌드할 때는 API 가 없어서 요청 때마다 만듦
export const dynamic = 'force-dynamic';

type Font = { name: string; data: Buffer; weight: 400 | 700; style: 'normal' };

// 글꼴은 PDF 와 같은 IBM Plex Sans KR. 코드에서 import 하지 않는 파일이라 next.config.ts 의 outputFileTracingIncludes 로 standalone 서버에 같이 넣음
// standalone 서버는 apps/web 폴더에서 돌아서 개발 서버와 같은 상대 경로로 찾음
const FONT_DIR = path.join(process.cwd(), 'assets/fonts');
let fonts: Promise<Font[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(path.join(FONT_DIR, 'IBMPlexSansKR-Regular.woff')).then((data): Font => ({ name: 'IBM Plex Sans KR', data, weight: 400, style: 'normal' })),
    readFile(path.join(FONT_DIR, 'IBMPlexSansKR-Bold.woff')).then((data): Font => ({ name: 'IBM Plex Sans KR', data, weight: 700, style: 'normal' })),
  ]).catch((error: unknown) => {
    // 못 읽었으면 다음 요청에서 다시 읽어 봄
    fonts = null;
    throw error;
  });
  return fonts;
}

// 같은 글, 같은 고친 시각이면 그림이 같으므로 한 번 그린 PNG 를 메모리에 둠
// 주소의 v 를 바꿔 가며 불러도 키는 API 가 준 고친 시각이라 다시 그리지 않음. 오래된 것부터 밀어냄
const CACHE_SIZE = 64;
const rendered = new Map<string, ArrayBuffer>();
function remember(key: string, png: ArrayBuffer) {
  rendered.set(key, png);
  if (rendered.size > CACHE_SIZE) rendered.delete(rendered.keys().next().value!);
}

const png = (body: ArrayBuffer) =>
  new Response(body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } });

// 그릴 수 없을 때(없는 글, 나만 보기, 잠긴 글, 글꼴 문제)는 사이트 기본 미리보기 그림으로 넘김
const fallback = () => new Response(null, { status: 307, headers: { Location: OG_IMAGE.url, 'Cache-Control': 'public, max-age=600' } });

export async function GET(_request: Request, { params }: RouteContext<'/blog/posts/[postId]/card.png'>) {
  const { postId } = await params;
  const result = await getBlogPostAsGuest(postId);
  if (!result.ok || !isPublicPost(result.data)) return fallback();
  const post = result.data;
  const key = `${post.id}:${post.updatedAt}`;
  const cached = rendered.get(key);
  if (cached) return png(cached);
  try {
    const image = new ImageResponse(
      <BlogShareCard
        title={post.title}
        room={post.room?.name ?? null}
        tags={post.tags}
        author={portfolio.name}
        date={formatDate(post.createdAt)}
        readMinutes={post.readMinutes}
        site={`${new URL(portfolio.siteUrl).host}${routes.blog}`}
      />,
      { ...SHARE_CARD_SIZE, fonts: await loadFonts() },
    );
    // ImageResponse 는 읽을 때 그리므로 여기서 다 받아 봐야 그리다 난 오류를 잡음
    const body = await image.arrayBuffer();
    remember(key, body);
    return png(body);
  } catch (error) {
    console.error('[card.png] 미리보기 그림을 못 그림', error);
    return fallback();
  }
}
