'use client';

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { readStore, useChristmasDecor, writeStore } from '@shared/lib';
import { loadSpotify, type EmbedController, type PlaybackUpdate } from '../lib/spotify';
import { nextTrack, trackEnded, TRACKS } from '../model/tracks';
import './christmas-records.css';

// 휴대폰 폭. christmas-records.css 의 @media (max-width: 640px) 와 같은 값
const PHONE = '(max-width: 640px)';
const subscribePhone = (onChange: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const usePhone = () => useSyncExternalStore(subscribePhone, () => matchMedia(PHONE).matches, () => false);

/** 시트를 이만큼(px) 끌어내리면 접음 */
const DRAG_TO_FOLD = 90;
/** 스크롤이 멈추고 이만큼(ms) 지나면 가장자리 LP 가 다시 나옴 */
const TUCK_MS = 700;
/** 재생을 누르고 이만큼(ms) 지나도 소리가 안 나면 브라우저가 막은 것으로 봄. iOS 와 인스타그램 앱 브라우저는 바깥에서 누른 재생을 막기도 함 */
const PLAY_WAIT_MS = 2500;
/** 처음 온 방문자에게 LP 를 알려 주는 쪽지. 페이지를 열고 이만큼 뒤에 나와서 이만큼 보이고, 이 브라우저에서는 한 번만 */
const NOTE_AFTER_MS = 4000;
const NOTE_FOR_MS = 5000;
const NOTE_KEY = 'xmas-lp-note';

/**
 * closed: 접힘. 휴대폰은 왼쪽 가장자리에 반쯤 숨은 LP, 더 넓은 화면은 책상 구석 재킷과 LP
 * open: 펼침. 휴대폰은 아래에서 올라오는 시트, 더 넓은 화면은 구석 카드
 * mini: 휴대폰에서 듣다가 접으면 판과 Spotify 플레이어만 화면 아래에 얇게 남음
 */
type Mode = 'closed' | 'open' | 'mini';

/** 크리스마스 시즌에 책상 구석에 놓인 LP. 누르면 펼쳐져 Spotify 로 크리스마스 메들리를 틂 */
export function ChristmasRecords() {
  const on = useChristmasDecor();
  return on ? <Records /> : null;
}

function Records() {
  const phone = usePhone();
  const [mode, setMode] = useState<Mode>('closed');
  // 한 번 펼치면 플레이어를 남겨 둠. 접었다 다시 펼쳐도 고른 곡이 그대로이고, 페이지를 옮겨도 이어짐
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 휴대폰에서 스크롤하는 동안 가장자리 LP 를 화면 밖으로 넣어 둠
  const [tucked, setTucked] = useState(false);
  // 재생을 눌렀는데 브라우저가 막아 소리가 안 남
  const [blocked, setBlocked] = useState(false);
  const [note, setNote] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const foldRef = useRef<HTMLButtonElement>(null);
  const sleeveRef = useRef<HTMLButtonElement>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  const controller = useRef<EmbedController | null>(null);
  const current = useRef(0);
  // 같은 곡의 끝 알림이 여러 번 와도 한 번만 다음 곡으로 넘김
  const ended = useRef<string | null>(null);
  const dragFrom = useRef<number | null>(null);
  const playWait = useRef(0);
  // 휴대폰 시트를 열며 방문 기록을 하나 넣었는지. 안드로이드 뒤로 가기가 페이지를 떠나지 않고 시트만 닫게 함
  const pushed = useRef(false);

  function waitForSound() {
    window.clearTimeout(playWait.current);
    playWait.current = window.setTimeout(() => setBlocked(true), PLAY_WAIT_MS);
  }

  function play(next: number) {
    current.current = next;
    ended.current = null;
    setIndex(next);
    const embed = controller.current;
    if (!embed) return;
    embed.loadUri(TRACKS[next]!.uri);
    embed.play();
    waitForSound();
  }

  function toggle() {
    const embed = controller.current;
    if (!embed) return;
    if (!playing) waitForSound();
    embed.togglePlay();
  }

  // 곡이 끝나면 다음 곡을 불러 이어서 틂
  const onPlayback = useEffectEvent((data: PlaybackUpdate) => {
    setPlaying(!data.isPaused);
    if (!data.isPaused) {
      window.clearTimeout(playWait.current);
      setBlocked(false);
    }
    const uri = TRACKS[current.current]!.uri;
    if (data.playingURI === uri && trackEnded(data) && ended.current !== uri) {
      ended.current = uri;
      play(nextTrack(current.current));
    }
  });

  useEffect(() => {
    const slot = slotRef.current;
    if (!started || !slot) return;
    let cancelled = false;
    let embed: EmbedController | null = null;
    // Spotify 가 넘겨받은 칸을 iframe 으로 바꿔 끼움. React 가 그리는 칸이 아니라 따로 만든 div 를 넘김
    // iframe 은 DOM 에서 옮기면 다시 불러와져서, 시트와 미니 플레이어는 같은 자리를 CSS 로만 바꿔 보여 줌
    const target = document.createElement('div');
    slot.append(target);
    loadSpotify().then(
      (api) => {
        if (cancelled) return;
        api.createController(target, { uri: TRACKS[current.current]!.uri, height: 80 }, (created) => {
          if (cancelled) {
            created.destroy();
            return;
          }
          embed = created;
          controller.current = created;
          created.addListener('playback_update', ({ data }) => onPlayback(data));
          setReady(true);
        });
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
      embed?.destroy();
      controller.current = null;
      window.clearTimeout(playWait.current);
      slot.replaceChildren();
    };
  }, [started]);

  // 처음 온 방문자에게 한 번만 LP 쪽지를 보여 줌
  useEffect(() => {
    if (readStore<boolean>(NOTE_KEY)) return;
    const show = window.setTimeout(() => {
      setNote(true);
      writeStore(NOTE_KEY, true);
    }, NOTE_AFTER_MS);
    const hide = window.setTimeout(() => setNote(false), NOTE_AFTER_MS + NOTE_FOR_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);

  // 시트를 연 뒤 뒤로 가기를 누르면 페이지 대신 시트를 접음
  const onBack = useEffectEvent(() => {
    if (!pushed.current) return;
    pushed.current = false;
    settle();
  });
  useEffect(() => {
    const back = () => onBack();
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // 지금 모양을 html 에 적어 둠. 휴대폰 시트가 열리면 뒤 페이지를 멈추고, 미니 플레이어가 있으면 그만큼 아래를 비움 (christmas-records.css)
  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'closed') delete root.dataset.records;
    else root.dataset.records = mode;
    return () => {
      delete root.dataset.records;
    };
  }, [mode]);

  // 휴대폰에서 접혀 있을 때, 스크롤하는 동안은 가장자리 LP 를 넣어 두고 멈추면 다시 꺼냄
  useEffect(() => {
    if (!phone || mode !== 'closed') return;
    let timer = 0;
    const onScroll = () => {
      setTucked(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTucked(false), TUCK_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
      setTucked(false);
    };
  }, [phone, mode]);

  function unfold() {
    setMode('open');
    setStarted(true);
    setNote(false);
    // 같은 주소로 기록만 하나 더함. Next 라우터가 pushState 를 자기 기록과 맞춰 줌 (node_modules/next/dist/docs 의 Native History API)
    if (phone && !pushed.current) {
      window.history.pushState({ xmasSheet: true }, '');
      pushed.current = true;
    }
    requestAnimationFrame(() => foldRef.current?.focus({ preventScroll: true }));
  }

  // 접기 단추, 뒤 그늘, 손잡이, Esc. 넣어 둔 기록이 있으면 뒤로 가기로 지워서 기록이 쌓이지 않게 하고, 실제로 접는 일은 popstate 에서 함
  function fold() {
    if (pushed.current) {
      window.history.back();
      return;
    }
    settle();
  }

  // 휴대폰에서 듣는 중이면 미니 플레이어로 남기고, 아니면 소리도 멈춤. 플레이어가 안 보이는 채로 노래만 나오지 않게 함
  function settle() {
    if (phone && playing) {
      setMode('mini');
      return;
    }
    stop();
  }

  function stop() {
    controller.current?.pause();
    window.clearTimeout(playWait.current);
    setBlocked(false);
    setMode('closed');
    requestAnimationFrame(() => (phone ? tabRef : sleeveRef).current?.focus({ preventScroll: true }));
  }

  // 휴대폰 시트의 손잡이를 끌어내리면 접음
  function dragStart(event: PointerEvent<HTMLDivElement>) {
    dragFrom.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragMove(event: PointerEvent<HTMLDivElement>) {
    if (dragFrom.current === null || !panelRef.current) return;
    const down = Math.max(0, event.clientY - dragFrom.current);
    panelRef.current.style.transform = down ? `translateY(${down}px)` : '';
  }
  function dragEnd(event: PointerEvent<HTMLDivElement>) {
    if (dragFrom.current === null) return;
    const down = event.clientY - dragFrom.current;
    dragFrom.current = null;
    if (panelRef.current) panelRef.current.style.transform = '';
    if (down > DRAG_TO_FOLD) fold();
  }

  const label = <span className="sr">크리스마스 메들리 LP 펼치기</span>;

  return (
    <div className="records" data-touched={started || undefined}>
      {mode === 'closed' && (
        <>
          <button className="records-sleeve" ref={sleeveRef} type="button" onClick={unfold} aria-expanded="false" aria-controls="xmas-records">
            <span className="records-vinyl records-peek" aria-hidden="true">
              <span className="records-label" />
            </span>
            <span className="records-cover" aria-hidden="true">
              X&apos;mas
            </span>
            {label}
          </button>
          <button className="records-tab" ref={tabRef} type="button" onClick={unfold} data-tucked={tucked || undefined} aria-expanded="false" aria-controls="xmas-records">
            <span className="records-vinyl records-tab-vinyl" aria-hidden="true">
              <span className="records-label" />
            </span>
            {label}
          </button>
        </>
      )}
      {mode === 'closed' && note && !tucked && (
        <button className="records-note-tip" type="button" onClick={unfold}>
          크리스마스 메들리 ♪
        </button>
      )}
      {mode === 'open' && <div className="records-backdrop" onClick={fold} aria-hidden="true" />}
      {started && (
        <section
          id="xmas-records"
          ref={panelRef}
          className="records-panel"
          hidden={mode === 'closed'}
          aria-label="크리스마스 메들리"
          data-mode={mode}
          data-playing={playing || undefined}
          onKeyDown={(event) => event.key === 'Escape' && fold()}
        >
          <div className="records-handle" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} aria-hidden="true" />
          <div className="records-head">
            <button className="records-deck" type="button" onClick={toggle} disabled={!ready}>
              <span className="records-vinyl" aria-hidden="true">
                <span className="records-label" />
              </span>
              <span className="records-shine" aria-hidden="true" />
              <span className="sr">{playing ? '일시정지' : '재생'}</span>
            </button>
            <div className="records-heading">
              <p className="records-title">크리스마스 메들리</p>
              <p className="records-hint" data-blocked={blocked || undefined}>
                {blocked ? '재생이 막혔어요. 아래 Spotify 의 ▶ 를 눌러 주세요' : playing ? '판이 돌아가는 중' : 'LP 를 누르면 재생돼요'}
              </p>
            </div>
            <button className="records-fold" ref={foldRef} type="button" onClick={fold} aria-expanded="true" aria-controls="xmas-records">
              접기
            </button>
          </div>
          <ol className="records-tracks">
            {TRACKS.map((track, at) => (
              <li key={track.uri}>
                <button type="button" onClick={() => play(at)} disabled={!ready} aria-current={at === index || undefined}>
                  <span className="records-track-title">{track.title}</span>
                  <span className="records-track-artist">{track.artist}</span>
                </button>
              </li>
            ))}
          </ol>
          {/* 미니 플레이어일 때만 보이는 판(누르면 다시 펼침)과 끄기 단추 */}
          <button className="records-mini-vinyl" type="button" onClick={unfold} aria-label="크리스마스 메들리 다시 펼치기">
            <span className="records-vinyl" aria-hidden="true">
              <span className="records-label" />
            </span>
          </button>
          {/* Spotify 공식 플레이어 자리. 로그인하지 않은 방문자는 곡마다 30초 미리듣기 */}
          <div className="records-player" ref={slotRef} />
          <button className="records-mini-close" type="button" onClick={stop} aria-label="음악 끄고 닫기">
            ×
          </button>
          {failed ? (
            <p className="records-note">Spotify 플레이어를 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>
          ) : (
            <p className="records-note">Spotify 에 로그인하지 않았다면 곡마다 30초씩 들려요.</p>
          )}
        </section>
      )}
    </div>
  );
}
