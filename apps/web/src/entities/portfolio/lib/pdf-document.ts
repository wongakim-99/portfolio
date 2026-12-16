// 포트폴리오 PDF 를 그림. 페이지와 같은 내용(코드의 기본판이나 관리실에서 고친 내용)을 받아 A4 로 그림
// app/gawon-portfolio.pdf/route.ts 가 요청 때 부르고, scripts/portfolio-pdf.mjs 와 그 테스트가 Node 로 바로 불러옴
// 그래서 pdfkit, node: 모듈 말고는 import 하지 않고 타입만 가져다 씀 (지워지는 타입 표기만, enum 과 생성자 매개변수 속성 금지)
// 글꼴은 부르는 쪽이 IBM Plex Sans KR WOFF 를 읽어 넘김 (브라우저 없이 홈서버 web 컨테이너에서 바로 그림)
import { inflateSync } from 'node:zlib';
import PDFDocument from 'pdfkit';
import type { Entry, Portfolio, RichText } from '../model/content';

export interface PdfEntry {
  title: string;
  period: string;
  award: string;
  role: string;
  desc: string;
  points: string[];
  stack: string[];
  link: string;
}

export interface PdfData {
  name: string;
  lead: string;
  email: string;
  github: string;
  site: string;
  about: { label: string; text: string }[];
  work: PdfEntry[];
  projects: PdfEntry[];
  skills: { label: string; items: string[] }[];
  history: { when: string; what: string; note: string }[];
}

/** IBM Plex Sans KR WOFF 파일 내용 */
export interface PdfFonts {
  regular: Uint8Array;
  semibold: Uint8Array;
  bold: Uint8Array;
}

type FontName = keyof PdfFonts;

const COLOR = { ink: '#15181c', soft: '#59616a', rule: '#d9dde1', link: '#2340c2', marker: '#ffe55c', award: '#d6352b' };
const MARGIN = { top: 52, bottom: 60, left: 56, right: 56 };
// fi, fl 합자를 쓰면 복사하거나 채용 사이트가 글자를 읽을 때 'Airflow' 가 'Airfow' 로 깨짐
const NO_LIGATURES = { liga: false, clig: false, dlig: false };
const opts = (options: PDFKit.TextOptions = {}): PDFKit.TextOptions => ({ features: NO_LIGATURES, ...options });

/* 내용 꺼내기 */

const clean = (text: string | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// 형광펜(mark)과 손글씨 메모(pen)를 섞은 줄은 글자만 이어 붙임
const plain = (rich: RichText) =>
  clean(typeof rich === 'string' ? rich : rich.map((part) => (typeof part === 'string' ? part : 'mark' in part ? part.mark : part.pen)).join(''));

function required<T extends string | readonly unknown[]>(value: T, what: string): T {
  if (!value || value.length === 0) throw new Error(`포트폴리오 내용에서 ${what} 이(가) 비어 있음`);
  return value;
}

function entry(item: Entry): PdfEntry {
  return {
    title: required(clean(item.title), 'title'),
    period: required(clean(item.period), 'period'),
    award: clean(item.award),
    role: clean(item.role),
    desc: clean(item.desc),
    points: item.points.map(plain),
    stack: item.stack.map((tech) => clean(tech)),
    link: item.link ?? '',
  };
}

/** 포트폴리오 내용을 PDF 에 그릴 모양으로 바꿈. 빠진 내용이 있으면 조용히 넘어가지 않고 실패함 */
export function toPdfData(content: Portfolio): PdfData {
  return {
    name: required(clean(content.name), 'name'),
    lead: required(clean(content.lead), 'lead'),
    email: required(clean(content.email), 'email'),
    github: required(content.github, 'github'),
    site: content.siteUrl ? `${content.siteUrl.replace(/\/$/, '')}/portfolio` : '',
    about: required(content.about.map((item) => ({ label: clean(item.label), text: clean(item.text) })), 'about'),
    work: required(content.work.map(entry), 'work'),
    projects: required(content.projects.map(entry), 'projects'),
    skills: required(content.skills.map((group) => ({ label: clean(group.label), items: group.items.map((tech) => clean(tech)) })), 'skills'),
    history: required(content.history.map((item) => ({ when: clean(item.when), what: clean(item.what), note: clean(item.note) })), 'history'),
  };
}

/* PDF 그리기 */

// pdfkit 이 WOFF 를 직접 풀면 순수 JS inflate 라 16초쯤 걸림. zlib 으로 TTF 로 풀어서 넘김
export function woffToSfnt(input: Uint8Array): Buffer {
  const woff = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (woff.toString('ascii', 0, 4) !== 'wOFF') return woff;
  const numTables = woff.readUInt16BE(12);
  const tables: { tag: Buffer; checksum: number; data: Buffer }[] = [];
  for (let i = 0; i < numTables; i++) {
    const at = 44 + i * 20;
    const offset = woff.readUInt32BE(at + 4);
    const compLength = woff.readUInt32BE(at + 8);
    const origLength = woff.readUInt32BE(at + 12);
    const raw = woff.subarray(offset, offset + compLength);
    tables.push({
      tag: woff.subarray(at, at + 4),
      checksum: woff.readUInt32BE(at + 16),
      data: compLength < origLength ? inflateSync(raw) : raw,
    });
  }
  const pad = (n: number) => (n + 3) & ~3;
  const headerSize = 12 + numTables * 16;
  const out = Buffer.alloc(headerSize + tables.reduce((sum, t) => sum + pad(t.data.length), 0));
  const log2 = Math.floor(Math.log2(numTables));
  out.writeUInt32BE(woff.readUInt32BE(4), 0);
  out.writeUInt16BE(numTables, 4);
  out.writeUInt16BE(2 ** log2 * 16, 6);
  out.writeUInt16BE(log2, 8);
  out.writeUInt16BE(numTables * 16 - 2 ** log2 * 16, 10);
  let offset = headerSize;
  tables.forEach((table, i) => {
    const at = 12 + i * 16;
    table.tag.copy(out, at);
    out.writeUInt32BE(table.checksum, at + 4);
    out.writeUInt32BE(offset, at + 8);
    out.writeUInt32BE(table.data.length, at + 12);
    table.data.copy(out, offset);
    offset += pad(table.data.length);
  });
  return out;
}

const stripScheme = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

function kstDate(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}.${parts.month}.${parts.day}`;
}

interface TextStyle {
  font?: FontName;
  size?: number;
  color?: string;
  indent?: number;
  gap?: number;
  lineGap?: number;
  link?: string;
}

class Layout {
  doc: PDFKit.PDFDocument;
  x: number;
  width: number;

  constructor(doc: PDFKit.PDFDocument) {
    this.doc = doc;
    this.x = MARGIN.left;
    this.width = doc.page.width - MARGIN.left - MARGIN.right;
  }

  get bottom() {
    return this.doc.page.height - MARGIN.bottom;
  }

  style(font: FontName, size: number, color = COLOR.ink) {
    this.doc.font(font).fontSize(size).fillColor(color);
    return this;
  }

  height(text: string, font: FontName, size: number, width: number, lineGap = 2) {
    this.doc.font(font).fontSize(size);
    return this.doc.heightOfString(text, opts({ width, lineGap }));
  }

  // 남은 공간이 모자라면 다음 쪽으로 넘김
  ensure(space: number) {
    if (this.doc.y + space > this.bottom) {
      this.doc.addPage();
      this.doc.y = MARGIN.top;
    }
  }

  text(text: string, { font = 'regular', size = 9.5, color = COLOR.ink, indent = 0, gap = 0, lineGap = 2, link }: TextStyle = {}) {
    this.style(font, size, color);
    this.doc.text(text, this.x + indent, this.doc.y, opts({ width: this.width - indent, lineGap, link, underline: false }));
    this.doc.y += gap;
  }

  /** 제목이 쪽 끝에 혼자 남지 않게 뒤따르는 첫 내용(keepWith)까지 들어갈 자리를 봄 */
  sectionTitle(title: string, keepWith = 46) {
    this.ensure(32 + keepWith);
    this.doc.y += 8;
    const y = this.doc.y;
    this.style('bold', 13);
    const w = this.doc.widthOfString(title, opts());
    // 웹 페이지의 형광펜 표시를 PDF 에도 옮김
    this.doc.rect(this.x - 2, y + 9, w + 4, 7).fill(COLOR.marker);
    this.style('bold', 13).doc.text(title, this.x, y, opts({ lineBreak: false }));
    this.doc.y = y + 24;
  }

  pointHeight(point: string) {
    return this.height(point, 'regular', 9.3, this.width - 11, 1.6) + 1.5;
  }

  /** 제목, 수상, 역할, 설명과 처음 두 줄. 긴 항목이 쪽을 넘어갈 때도 이만큼은 한 쪽에 같이 둠 */
  entryStartHeight(item: PdfEntry) {
    const w = this.width;
    let h = this.height(item.title, 'bold', 11.5, w - 110) + 4;
    if (item.award) h += this.height(item.award, 'semibold', 8.8, w) + 1;
    if (item.role) h += this.height(item.role, 'regular', 9, w) + 3;
    if (item.desc) h += this.height(item.desc, 'regular', 9.5, w) + 3;
    for (const point of item.points.slice(0, 2)) h += this.pointHeight(point);
    return h;
  }

  entryHeight(item: PdfEntry) {
    let h = this.entryStartHeight(item);
    for (const point of item.points.slice(2)) h += this.pointHeight(point);
    if (item.stack.length) h += this.stackHeight(item) + 5;
    if (item.link) h += 14;
    return h + 13;
  }

  stackHeight(item: PdfEntry) {
    return this.height(`Tech: ${item.stack.join(', ')}`, 'regular', 8.5, this.width);
  }

  entry(item: PdfEntry) {
    // 짧은 항목은 두 쪽으로 갈라지지 않게 통째로 재서 넘김
    // 쪽의 40% 를 넘는 긴 항목은 통째로 넘기면 앞 쪽이 비어 보여서, 머리와 처음 두 줄만 같이 두고 나머지는 줄 단위로 넘어감
    const full = this.entryHeight(item);
    if (this.doc.y + full > this.bottom) this.ensure(full > (this.bottom - MARGIN.top) * 0.4 ? this.entryStartHeight(item) : full);
    const { doc } = this;
    const y = doc.y;
    this.style('regular', 8.8, COLOR.soft);
    doc.text(item.period, this.x, y + 2.5, opts({ width: this.width, align: 'right', lineBreak: false }));
    this.style('bold', 11.5);
    doc.text(item.title, this.x, y, opts({ width: this.width - 110, lineGap: 1 }));
    doc.y += 2;
    if (item.award) this.text(item.award, { font: 'semibold', size: 8.8, color: COLOR.award, gap: 1 });
    if (item.role) this.text(item.role, { size: 9, color: COLOR.soft, gap: 3 });
    if (item.desc) this.text(item.desc, { size: 9.5, gap: 3 });
    for (const point of item.points) {
      // 긴 항목은 줄마다 남은 공간을 봐서 글머리표와 글이 다른 쪽으로 갈라지지 않게 함
      this.ensure(this.pointHeight(point));
      const top = doc.y;
      this.style('regular', 9.3, COLOR.soft);
      doc.text('-', this.x + 1, top, opts({ lineBreak: false }));
      doc.y = top;
      this.text(point, { size: 9.3, indent: 11, gap: 1.5, lineGap: 1.6 });
    }
    if (item.stack.length) {
      this.ensure(this.stackHeight(item) + 5 + (item.link ? 14 : 0));
      doc.y += 3;
      this.text(`Tech: ${item.stack.join(', ')}`, { size: 8.5, color: COLOR.soft, gap: 2 });
    }
    if (item.link) this.text(stripScheme(item.link), { size: 8.5, color: COLOR.link, link: item.link });
    doc.y += 14;
  }

  labelRows(rows: { label: string; text: string; note?: string }[], labelWidth: number) {
    for (const { label, text, note } of rows) {
      const body = note ? `${text}  ${note}` : text;
      const h = Math.max(this.height(body, 'regular', 9.5, this.width - labelWidth), this.height(label, 'semibold', 9.5, labelWidth - 8));
      this.ensure(h + 5);
      const y = this.doc.y;
      this.style('semibold', 9.5);
      this.doc.text(label, this.x, y, opts({ width: labelWidth - 8, lineGap: 2 }));
      this.style('regular', 9.5);
      this.doc.text(text, this.x + labelWidth, y, opts({ width: this.width - labelWidth, lineGap: 2, continued: Boolean(note) }));
      if (note) this.style('regular', 8.8, COLOR.soft).doc.text(`  ${note}`, opts({ lineGap: 2 }));
      this.doc.y = y + h + 5;
    }
  }
}

/** PDF 파일 내용과 쪽 수. generatedAt 은 꼬리말의 기준일 */
export function renderPortfolioPdf(data: PdfData, fonts: PdfFonts, { generatedAt = new Date() }: { generatedAt?: Date } = {}): Promise<{ pdf: Buffer; pages: number }> {
  const regular = woffToSfnt(fonts.regular);
  const doc = new PDFDocument({
    size: 'A4',
    margins: MARGIN,
    bufferPages: true,
    lang: 'ko-KR',
    displayTitle: true,
    // 기본 글꼴(Helvetica)을 pdfkit 패키지 폴더에서 읽지 않게 처음부터 우리 글꼴로 시작함
    font: regular,
    info: {
      Title: `${data.name} 포트폴리오`,
      Author: data.name,
      Subject: data.lead,
      CreationDate: generatedAt,
      ModDate: generatedAt,
    },
  });
  doc.registerFont('regular', regular);
  doc.registerFont('semibold', woffToSfnt(fonts.semibold));
  doc.registerFont('bold', woffToSfnt(fonts.bold));
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const page = new Layout(doc);

  // 머리: 이름, 한 줄 소개, 연락처
  doc.y = MARGIN.top;
  page.text(data.name, { font: 'bold', size: 28, gap: 2, lineGap: 0 });
  page.text(data.lead, { size: 11.5, color: COLOR.soft, gap: 8 });
  const contacts = [
    { text: data.email, link: `mailto:${data.email}` },
    { text: stripScheme(data.github), link: data.github },
    ...(data.site ? [{ text: stripScheme(data.site), link: data.site }] : []),
  ];
  page.style('regular', 9, COLOR.link);
  let cx = page.x;
  const cy = doc.y;
  for (const [i, contact] of contacts.entries()) {
    if (i > 0) {
      page.style('regular', 9, COLOR.rule);
      doc.text('|', cx, cy, opts({ lineBreak: false }));
      cx += doc.widthOfString('|', opts()) + 8;
      page.style('regular', 9, COLOR.link);
    }
    doc.text(contact.text, cx, cy, opts({ link: contact.link, lineBreak: false }));
    cx += doc.widthOfString(contact.text, opts()) + 8;
  }
  doc.y = cy + 20;
  doc.moveTo(page.x, doc.y).lineTo(page.x + page.width, doc.y).lineWidth(0.8).strokeColor(COLOR.rule).stroke();
  doc.y += 6;

  page.sectionTitle('소개');
  page.labelRows(data.about.map(({ label, text }) => ({ label, text })), 64);

  page.sectionTitle('경력', page.entryStartHeight(data.work[0]!));
  data.work.forEach((item) => page.entry(item));

  page.sectionTitle('프로젝트', page.entryStartHeight(data.projects[0]!));
  data.projects.forEach((item) => page.entry(item));

  page.sectionTitle('기술');
  page.labelRows(data.skills.map(({ label, items }) => ({ label, text: items.join(', ') })), 78);

  page.sectionTitle('이력');
  page.labelRows(data.history.map(({ when, what, note }) => ({ label: when, text: what, note })), 108);

  // 쪽 번호와 기준일
  const range = doc.bufferedPageRange();
  const footer = `${kstDate(generatedAt)} 기준${data.site ? `, 최신본은 ${stripScheme(data.site)}` : ''}`;
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const y = doc.page.height - MARGIN.bottom + 26;
    doc.page.margins.bottom = 0;
    page.style('regular', 7.8, COLOR.soft);
    doc.text(footer, page.x, y, opts({ lineBreak: false }));
    doc.text(`${i + 1} / ${range.count}`, page.x, y, opts({ width: page.width, align: 'right', lineBreak: false }));
    doc.page.margins.bottom = MARGIN.bottom;
  }

  doc.end();
  return done.then((pdf) => ({ pdf, pages: range.count }));
}
