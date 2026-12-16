import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadPortfolio, PORTFOLIO_PDF } from '@entities/portfolio';
import { renderPortfolioPdf, toPdfData, type PdfFonts } from '@entities/portfolio/server';

// 포트폴리오 PDF (/gawon-portfolio.pdf). 관리실에서 포트폴리오를 고치면 바로 같은 내용으로 나가도록 빌드 때가 아니라 요청 때 그림
// 고친 내용이 없거나 API 가 꺼져 있으면 코드의 기본판으로 그려서 PDF 가 비지 않음
export const dynamic = 'force-dynamic';

// 글꼴은 페이지, 블로그 미리보기 그림과 같은 IBM Plex Sans KR. import 하지 않는 파일이라 next.config.ts 의 outputFileTracingIncludes 로 standalone 서버에 같이 넣음
const FONT_DIR = path.join(process.cwd(), 'assets/fonts');
let fonts: Promise<PdfFonts> | null = null;
function loadFonts() {
  fonts ??= Promise.all(['Regular', 'SemiBold', 'Bold'].map((weight) => readFile(path.join(FONT_DIR, `IBMPlexSansKR-${weight}.woff`))))
    .then(([regular, semibold, bold]) => ({ regular: regular!, semibold: semibold!, bold: bold! }))
    .catch((error: unknown) => {
      // 못 읽었으면 다음 요청에서 다시 읽어 봄
      fonts = null;
      throw error;
    });
  return fonts;
}

// 내용이 같으면 PDF 도 같으므로 마지막으로 그린 것 하나만 메모리에 둠. 동시에 온 요청은 같은 그리기를 기다림
let rendered: { tag: string; pdf: Promise<Uint8Array<ArrayBuffer>> } | null = null;

export async function GET(request: Request) {
  const { portfolio, updatedAt } = await loadPortfolio();
  const tag = `"${createHash('sha256').update(JSON.stringify(portfolio)).digest('base64url').slice(0, 27)}"`;
  const headers = {
    'Cache-Control': 'public, max-age=0, must-revalidate',
    ETag: tag,
  };
  if (request.headers.get('if-none-match') === tag) return new Response(null, { status: 304, headers });

  if (rendered?.tag !== tag) {
    const generatedAt = updatedAt ? new Date(updatedAt) : new Date();
    const pdf = loadFonts()
      .then((files) => renderPortfolioPdf(toPdfData(portfolio), files, { generatedAt }))
      .then(({ pdf: body }) => new Uint8Array(body));
    rendered = { tag, pdf };
    // 실패한 그리기는 남기지 않고 다음 요청에서 다시 그림
    pdf.catch(() => {
      if (rendered?.pdf === pdf) rendered = null;
    });
  }
  try {
    const body = await rendered.pdf;
    return new Response(body, {
      headers: {
        ...headers,
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="gawon-portfolio.pdf"; filename*=UTF-8''${encodeURIComponent(PORTFOLIO_PDF.filename)}`,
      },
    });
  } catch (error) {
    console.error('[pdf] 포트폴리오 PDF 를 그리지 못함', error);
    return new Response('PDF 를 만들지 못했습니다. 잠시 뒤에 다시 시도해 주세요.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
}
