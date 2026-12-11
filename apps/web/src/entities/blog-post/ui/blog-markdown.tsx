'use client';

import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { ImageViewer, YoutubeCard, type ViewerImage, type YoutubeVideo } from '@shared/ui';
import { remarkHeadingIds } from '../lib/headings';
import { loneVideoId, type ParagraphNode } from '../lib/lone-video';
import { rehypeLineBreaks } from '../lib/rehype-line-breaks';
import { rehypeNoteColors } from '../lib/rehype-note-colors';
import { rehypeTableWidths } from '../lib/rehype-table-widths';
import { remarkCallout } from '../lib/remark-callout';
import './blog-markdown.css';

// 블로그 본문 마크다운. 노션에서 쓰던 제목, 목록, 체크리스트, 표, 코드, 인용, 콜아웃, 사진을 그대로 그림
// 글 안의 HTML 은 그리지 않고(react-markdown 기본, 표 칸 안 줄바꿈 <br> 과 노션 색 <span color> 만 살림), 링크 주소의 javascript: 같은 것도 걸러짐
// 줄바꿈은 쓴 그대로 살림(remark-breaks). 예전에 줄글로 쓴 글도 줄이 붙지 않음

interface HastNode {
  type: string;
  value?: string;
  children?: HastNode[];
  properties?: Record<string, unknown>;
}

const textOf = (node?: HastNode): string => (node?.type === 'text' ? (node.value ?? '') : (node?.children ?? []).map(textOf).join(''));

function CodeBlock({ node, children }: { node?: HastNode; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const code = node?.children?.find((child) => child.type === 'element');
  const classes = (code?.properties?.className as string[] | undefined) ?? [];
  const language = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length);

  async function copy() {
    try {
      await navigator.clipboard.writeText(textOf(code).replace(/\n$/, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // 복사를 못 하는 브라우저면 그냥 둠
    }
  }

  return (
    <div className="md-code">
      <div className="md-code-bar">
        <span>{language ?? 'text'}</span>
        <button type="button" onClick={copy}>
          {copied ? '복사함' : '복사'}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

// 글 제목이 h1 이라 본문의 # 은 한 단계 아래 제목으로 그림
// id 는 remarkHeadingIds 가 붙인 목차 주소(#h-...). 목차 링크가 이 id 로 제목을 찾아감
const COMPONENTS: Components = {
  h1: ({ id, children }) => <h2 id={id} className="md-h1">{children}</h2>,
  h2: ({ id, children }) => <h3 id={id} className="md-h2">{children}</h3>,
  h3: ({ id, children }) => <h4 id={id} className="md-h3">{children}</h4>,
  h4: ({ children }) => <h5 className="md-h4">{children}</h5>,
  a: ({ href, children }) => {
    const external = Boolean(href && /^https?:\/\//.test(href));
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  // 문단 안에 들어가므로 figure 대신 span 으로 감쌈. 제목(따옴표 안 글)이 있으면 사진 아래 캡션으로
  // 그냥 누르면 BlogMarkdown 이 가로채 사진 보기 창으로 열고, Cmd 클릭이나 휠 클릭은 링크대로 새 탭에서 열림
  img: ({ src, alt, title }) => {
    if (typeof src !== 'string' || !src) return null;
    return (
      <span className="md-figure">
        <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`${alt || '사진'} 크게 보기`}>
          {/* 글 사진은 API 가 줄여 둔 파일이라 next/image 최적화를 거치지 않음 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" />
        </a>
        {title && <span className="md-caption">{title}</span>}
      </span>
    );
  },
  // 글쓰기에서 칸 너비를 정한 표는 rehype-table-widths 가 단 너비(style)를 그대로 넘김
  table: ({ children, style, className }) => (
    <div className="md-table">
      <table style={style} className={className}>
        {children}
      </table>
    </div>
  ),
  pre: ({ node, children }) => <CodeBlock node={node as HastNode | undefined}>{children}</CodeBlock>,
  aside: ({ node, children }) => (
    <aside className="md-callout">
      <span className="md-callout-icon" aria-hidden="true">
        {String((node as HastNode | undefined)?.properties?.dataIcon ?? '')}
      </span>
      <div>{children}</div>
    </aside>
  ),
};

interface Viewer {
  images: ViewerImage[];
  start: number;
  origin: DOMRect;
}

/** videos 는 API 가 확인해 둔 본문 속 유튜브 영상. 유튜브 링크만 있는 문단을 피드와 같은 카드로 그리고, 모르는 영상은 글자 링크로 둠 */
export function BlogMarkdown({ source, videos = [] }: { source: string; videos?: YoutubeVideo[] }) {
  const [viewer, setViewer] = useState<Viewer | null>(null);

  // 사진 링크마다 핸들러를 달지 않고 본문에서 한 번에 받음. 본문의 사진을 차례대로 모아 좌우로 넘겨 볼 수 있게 함
  function openPhoto(event: MouseEvent<HTMLDivElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const clicked = (event.target as Element).closest('.md-figure > a')?.querySelector('img');
    if (!clicked) return;
    const photos = [...event.currentTarget.querySelectorAll<HTMLImageElement>('.md-figure > a > img')];
    const start = photos.indexOf(clicked);
    if (start < 0) return;
    event.preventDefault();
    setViewer({
      images: photos.map((photo) => ({
        src: photo.currentSrc || photo.src,
        alt: photo.alt,
        caption: photo.closest('.md-figure')?.querySelector('.md-caption')?.textContent || undefined,
      })),
      start,
      origin: clicked.getBoundingClientRect(),
    });
  }

  const components = useMemo<Components>(() => {
    if (!videos.length) return COMPONENTS;
    const byId = new Map(videos.map((video) => [video.id, video]));
    return {
      ...COMPONENTS,
      p: ({ node, children }) => {
        const video = byId.get(loneVideoId(node as ParagraphNode | undefined) ?? '');
        return video ? <YoutubeCard video={video} /> : <p>{children}</p>;
      },
    };
  }, [videos]);

  return (
    <>
      <div className="md" onClick={openPhoto}>
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks, remarkCallout, remarkHeadingIds]} rehypePlugins={[rehypeTableWidths, rehypeLineBreaks, rehypeNoteColors, rehypeHighlight]} components={components}>
          {source}
        </ReactMarkdown>
      </div>
      {viewer && <ImageViewer {...viewer} onClose={() => setViewer(null)} />}
    </>
  );
}
