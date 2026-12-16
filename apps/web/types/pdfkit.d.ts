// pdfkit 0.21 은 타입을 같이 내지 않음. 포트폴리오 PDF(src/entities/portfolio/lib/pdf-document.ts)가 쓰는 만큼만 적음
declare namespace PDFKit {
  interface TextOptions {
    width?: number;
    align?: 'left' | 'center' | 'right' | 'justify';
    lineGap?: number;
    lineBreak?: boolean;
    continued?: boolean;
    underline?: boolean;
    link?: string;
    features?: Record<string, boolean>;
  }

  interface DocumentOptions {
    size?: string;
    margins?: { top: number; bottom: number; left: number; right: number };
    bufferPages?: boolean;
    lang?: string;
    displayTitle?: boolean;
    font?: string | Uint8Array;
    info?: { Title?: string; Author?: string; Subject?: string; CreationDate?: Date; ModDate?: Date };
  }

  interface PDFPage {
    width: number;
    height: number;
    margins: { top: number; bottom: number; left: number; right: number };
  }

  interface PDFDocument {
    x: number;
    y: number;
    page: PDFPage;
    font(src: string | Uint8Array): this;
    fontSize(size: number): this;
    fillColor(color: string): this;
    strokeColor(color: string): this;
    lineWidth(width: number): this;
    text(text: string, x?: number, y?: number, options?: TextOptions): this;
    text(text: string, options?: TextOptions): this;
    heightOfString(text: string, options?: TextOptions): number;
    widthOfString(text: string, options?: TextOptions): number;
    rect(x: number, y: number, width: number, height: number): this;
    fill(color?: string): this;
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    stroke(): this;
    addPage(): this;
    switchToPage(index: number): this;
    bufferedPageRange(): { start: number; count: number };
    registerFont(name: string, src: string | Uint8Array): this;
    on(event: 'data', listener: (chunk: Buffer) => void): this;
    on(event: 'end', listener: () => void): this;
    on(event: 'error', listener: (error: Error) => void): this;
    end(): void;
  }
}

declare module 'pdfkit' {
  const PDFDocument: new (options?: PDFKit.DocumentOptions) => PDFKit.PDFDocument;
  export default PDFDocument;
}
