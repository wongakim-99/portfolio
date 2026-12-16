// 포트폴리오 슬라이스의 서버 전용 창구. PDF 그리기는 pdfkit 과 node: 모듈을 써서 브라우저 쪽 index.ts 에 섞지 않음
// app/gawon-portfolio.pdf/route.ts 만 씀
export { renderPortfolioPdf, toPdfData } from './lib/pdf-document';
export type { PdfFonts } from './lib/pdf-document';
