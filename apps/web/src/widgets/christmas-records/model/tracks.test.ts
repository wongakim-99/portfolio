import { describe, expect, it } from 'vitest';
import { nextTrack, trackEnded, TRACKS } from './tracks';

describe('크리스마스 메들리', () => {
  it('다섯 곡을 차례로 돌고 마지막 다음은 첫 곡', () => {
    expect(TRACKS.map((track) => track.artist)).toEqual(['Mariah Carey', 'Wham!', 'Ariana Grande', 'Kylie Minogue', 'Glee Cast']);
    expect(TRACKS.every((track) => /^spotify:track:[A-Za-z0-9]{22}$/.test(track.uri))).toBe(true);
    expect(nextTrack(0)).toBe(1);
    expect(nextTrack(TRACKS.length - 1)).toBe(0);
  });

  it('재생 중이면 끝나기 직전에, 멈춘 상태면 정말 끝까지 가야 끝난 것으로 봄', () => {
    const state = { isPaused: false, isBuffering: false, duration: 30_000, position: 0 };
    expect(trackEnded({ ...state, position: 12_000 })).toBe(false);
    expect(trackEnded({ ...state, position: 28_000 })).toBe(false);
    expect(trackEnded({ ...state, position: 28_600 })).toBe(true);
    // 방문자가 끝 무렵에 직접 멈춘 것은 넘기지 않음
    expect(trackEnded({ ...state, position: 28_600, isPaused: true })).toBe(false);
    expect(trackEnded({ ...state, position: 30_000, isPaused: true })).toBe(true);
    // 길이를 아직 모르면 넘기지 않음
    expect(trackEnded({ ...state, duration: 0 })).toBe(false);
  });
});
