import { shareTags, shareTitle, shareTitleSize } from '../lib/share-card';

// 블로그 글 링크 미리보기 그림 (1200x630). app/blog/posts/[postId]/card.png 가 next/og 로 PNG 를 만듦
// 사이트 기본 미리보기(public/og.png, 원본 scripts/og-image.html)와 같은 책상 위 종이 모양. 표지를 고르지 않은 공개 글에만 씀
// next/og(satori)가 그려서 flex 배치와 인라인 스타일만 씀. 여러 자식을 둔 div 는 display: flex 가 꼭 있어야 함
// 색은 shared/styles/tokens.css 의 밝은 화면 값 (satori 는 CSS 변수를 모름)

const COLOR = {
  desk: '#d5dbe0',
  grain: '#c3cad1',
  paper: '#fcfcfa',
  rule: '#e2e5e7',
  ink: '#15181c',
  soft: '#59616a',
  pen: '#2340c2',
  tape: '#17191c',
  tapeText: '#f3f4f5',
  led: '#27c35f',
};
const STICKER_SHADOW = '0 1px 1px rgba(15, 20, 25, .25), 0 3px 8px rgba(15, 20, 25, .18)';

export interface ShareCardProps {
  title: string;
  /** 방 이름. 방이 없는 글이면 null */
  room: string | null;
  tags: string[];
  author: string;
  /** 화면에 그대로 쓰는 날짜 글자 (2026년 12월 11일) */
  date: string;
  readMinutes: number | null;
  /** 오른쪽 아래 라벨 테이프에 찍는 주소 (gawondev.com/blog) */
  site: string;
}

export function BlogShareCard({ title, room, tags, author, date, readMinutes, site }: ShareCardProps) {
  const tagLine = shareTags(tags);
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: '100%',
        height: '100%',
        backgroundColor: COLOR.desk,
        // satori 는 점 크기를 px 로 주면 못 그려서, 칸(22px) 가운데에 원을 두고 % 로 크기를 줌
        backgroundImage: `radial-gradient(circle at 11px 11px, ${COLOR.grain} 10%, transparent 0%)`,
        backgroundSize: '22px 22px',
        color: COLOR.ink,
        fontFamily: 'IBM Plex Sans KR',
      }}
    >
      {/* 줄 쳐진 종이 한 장. 기본 미리보기처럼 살짝 비뚤게 놓음 */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 66,
          width: 1040,
          height: 476,
          display: 'flex',
          flexDirection: 'column',
          padding: '58px 72px 0',
          backgroundColor: COLOR.paper,
          backgroundImage: `repeating-linear-gradient(180deg, transparent 0px, transparent 47px, ${COLOR.rule} 47px, ${COLOR.rule} 48px)`,
          transform: 'rotate(-1.2deg)',
          boxShadow: '0 1px 2px rgba(15, 20, 25, .10), 0 18px 40px rgba(15, 20, 25, .18)',
        }}
      >
        {/* 종이를 붙인 투명 테이프 */}
        <div
          style={{
            position: 'absolute',
            top: -18,
            left: 445,
            width: 150,
            height: 38,
            backgroundColor: 'rgba(255, 255, 255, .55)',
            border: '1px solid rgba(255, 255, 255, .7)',
            transform: 'rotate(2deg)',
          }}
        />
        {/* 글 화면 머리와 같은 순서: 방 라벨 테이프, 글쓴이, 날짜, 읽는 시간 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 25, color: COLOR.soft }}>
          {room && (
            <div style={{ display: 'flex', padding: '5px 16px', borderRadius: 3, backgroundColor: COLOR.tape, color: COLOR.tapeText, fontWeight: 700, boxShadow: STICKER_SHADOW }}>
              {room}
            </div>
          )}
          <div style={{ display: 'flex', color: COLOR.ink, fontWeight: 700 }}>{author}</div>
          <div style={{ display: 'flex' }}>{date}</div>
          {readMinutes ? <div style={{ display: 'flex' }}>{`${readMinutes}분 읽기`}</div> : null}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 30,
            fontSize: shareTitleSize(title),
            fontWeight: 700,
            lineHeight: 1.3,
            letterSpacing: -1.5,
            wordBreak: 'keep-all',
          }}
        >
          {shareTitle(title)}
        </div>
        {tagLine.length > 0 && (
          <div style={{ display: 'flex', gap: 18, marginTop: 'auto', marginBottom: 60, fontSize: 25, color: COLOR.pen }}>
            {tagLine.map((tag) => (
              <div key={tag} style={{ display: 'flex' }}>{`#${tag}`}</div>
            ))}
          </div>
        )}
      </div>
      {/* 홈 노트북의 라벨 테이프처럼 주소와 켜진 LED */}
      <div
        style={{
          position: 'absolute',
          right: 118,
          bottom: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 22px',
          borderRadius: 3,
          backgroundColor: COLOR.tape,
          color: COLOR.tapeText,
          fontSize: 30,
          fontWeight: 700,
          transform: 'rotate(1.6deg)',
          boxShadow: STICKER_SHADOW,
        }}
      >
        <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: COLOR.led, boxShadow: `0 0 8px ${COLOR.led}` }} />
        {site}
      </div>
    </div>
  );
}
