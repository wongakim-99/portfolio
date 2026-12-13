'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useChristmasSeason } from '@shared/lib';
import { loadSpotify, type EmbedController, type PlaybackUpdate } from '../lib/spotify';
import { nextTrack, trackEnded, TRACKS } from '../model/tracks';
import './christmas-records.css';

/** 크리스마스 시즌에 화면 왼쪽 아래 책상 구석에 놓인 LP. 누르면 펼쳐져 Spotify 로 크리스마스 메들리를 틂 */
export function ChristmasRecords() {
  const on = useChristmasSeason();
  return on ? <Records /> : null;
}

function Records() {
  const [open, setOpen] = useState(false);
  // 한 번 펼치면 플레이어를 남겨 둠. 접었다 다시 펼쳐도 고른 곡이 그대로이고, 페이지를 옮겨도 이어짐
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const foldRef = useRef<HTMLButtonElement>(null);
  const sleeveRef = useRef<HTMLButtonElement>(null);
  const controller = useRef<EmbedController | null>(null);
  const current = useRef(0);
  // 같은 곡의 끝 알림이 여러 번 와도 한 번만 다음 곡으로 넘김
  const ended = useRef<string | null>(null);

  function play(next: number) {
    current.current = next;
    ended.current = null;
    setIndex(next);
    const embed = controller.current;
    if (!embed) return;
    embed.loadUri(TRACKS[next]!.uri);
    embed.play();
  }

  // 곡이 끝나면 다음 곡을 불러 이어서 틂
  const onPlayback = useEffectEvent((data: PlaybackUpdate) => {
    setPlaying(!data.isPaused);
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
      slot.replaceChildren();
    };
  }, [started]);

  function unfold() {
    setOpen(true);
    setStarted(true);
    requestAnimationFrame(() => foldRef.current?.focus());
  }

  // 접으면 소리도 멈춤. 플레이어가 안 보이는 채로 노래만 나오지 않게 함
  function fold() {
    controller.current?.pause();
    setOpen(false);
    requestAnimationFrame(() => sleeveRef.current?.focus());
  }

  return (
    <div className="records">
      {!open && (
        <button className="records-sleeve" ref={sleeveRef} type="button" onClick={unfold} aria-expanded="false" aria-controls="xmas-records">
          <span className="records-vinyl records-peek" aria-hidden="true">
            <span className="records-label" />
          </span>
          <span className="records-cover" aria-hidden="true">
            X&apos;mas
          </span>
          <span className="sr">크리스마스 메들리 LP 펼치기</span>
        </button>
      )}
      {started && (
        <section
          id="xmas-records"
          className="records-panel"
          hidden={!open}
          aria-label="크리스마스 메들리"
          data-playing={playing || undefined}
          onKeyDown={(event) => event.key === 'Escape' && fold()}
        >
          <div className="records-head">
            <button className="records-deck" type="button" onClick={() => controller.current?.togglePlay()} disabled={!ready}>
              <span className="records-vinyl" aria-hidden="true">
                <span className="records-label" />
              </span>
              <span className="records-shine" aria-hidden="true" />
              <span className="sr">{playing ? '일시정지' : '재생'}</span>
            </button>
            <div className="records-heading">
              <p className="records-title">크리스마스 메들리</p>
              <p className="records-hint">{playing ? '판이 돌아가는 중' : 'LP 를 누르면 재생돼요'}</p>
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
          {/* Spotify 공식 플레이어 자리. 로그인하지 않은 방문자는 곡마다 30초 미리듣기 */}
          <div className="records-player" ref={slotRef} />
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
