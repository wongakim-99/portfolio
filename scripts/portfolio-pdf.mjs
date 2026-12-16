// 로컬에서 포트폴리오 PDF 를 바로 뽑아 보는 도구 (npm run pdf). 운영에서는 web 이 요청 때 그림 (apps/web/src/app/gawon-portfolio.pdf/route.ts)
// 페이지와 같은 그리기 코드(entities/portfolio/lib/pdf-document.ts)와 코드의 기본판(content.ts)을 씀. Node 24 가 .ts 를 바로 불러옴
// 관리실에서 고친 내용이 아니라 기본판으로 그림. 고친 내용으로 보려면 npm run dev 를 띄우고 /gawon-portfolio.pdf 를 염
import { readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portfolio } from '../apps/web/src/entities/portfolio/model/content.ts';
import { renderPortfolioPdf, toPdfData } from '../apps/web/src/entities/portfolio/lib/pdf-document.ts';

const FONT_DIR = fileURLToPath(new URL('../apps/web/assets/fonts/', import.meta.url));

/** 페이지와 같은 IBM Plex Sans KR 글꼴 */
export function readFonts() {
  const read = (weight) => readFileSync(path.join(FONT_DIR, `IBMPlexSansKR-${weight}.woff`));
  return { regular: read('Regular'), semibold: read('SemiBold'), bold: read('Bold') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.join(os.tmpdir(), 'gawon-portfolio.pdf');
  const { pdf, pages } = await renderPortfolioPdf(toPdfData(portfolio), readFonts());
  writeFileSync(out, pdf);
  console.log(`[pdf] ${out} (${pages}쪽, 기본판)`);
}
