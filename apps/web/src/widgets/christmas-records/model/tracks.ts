// 크리스마스 LP 에 담은 메들리. 곡 파일은 두지 않고 Spotify 공식 플레이어에 곡 주소(spotify:track:…)를 하나씩 불러 차례로 틂
// 로그인하지 않은 방문자는 Spotify 가 곡마다 30초 미리듣기만 내줘서, 그대로 이어 들으면 짧은 메들리가 됨

export interface Track {
  title: string;
  artist: string;
  uri: string;
}

export const TRACKS: readonly Track[] = [
  { title: 'All I Want for Christmas Is You', artist: 'Mariah Carey', uri: 'spotify:track:0bYg9bo50gSsH3LtXe2SQn' },
  { title: 'Last Christmas', artist: 'Wham!', uri: 'spotify:track:2FRnf9qhLbvw8fu4IBXx78' },
  { title: 'Santa Tell Me', artist: 'Ariana Grande', uri: 'spotify:track:0lizgQ7Qw35od7CYaoMBZb' },
  { title: 'Santa Baby', artist: 'Kylie Minogue', uri: 'spotify:track:2SBr3MK1sdMs8IxdRcN6qz' },
  // 2012년 Glee 크리스마스 앨범판은 Spotify 에서 찾지 못해 같은 녹음이 실린 공식 모음집(Glee Christmas Songs) 것을 씀
  { title: 'Jingle Bell Rock', artist: 'Glee Cast', uri: 'spotify:track:3tVa2fJxuuFdgab2X1PyD4' },
];

/** 마지막 곡 다음은 첫 곡으로 돌아감 */
export const nextTrack = (index: number) => (index + 1) % TRACKS.length;

/** Spotify 플레이어가 알려 주는 재생 상태 (시간은 ms) */
export interface PlaybackState {
  isPaused: boolean;
  isBuffering: boolean;
  duration: number;
  position: number;
}

/** 재생 중에 끝나기 직전 이만큼(ms) 안으로 들어오면 끝난 것으로 봄. 재생 알림이 1초쯤 간격이라 마지막 알림이 끝보다 조금 앞에 옴 */
const END_MARGIN_MS = 1500;
/** 멈춘 상태면 정말 끝까지 갔을 때만 끝난 것으로 봄. 방문자가 끝 무렵에 직접 멈춘 것과 구분함 */
const PAUSED_END_MS = 250;

/** 지금 곡이 끝까지 재생됐는지 */
export function trackEnded(state: PlaybackState) {
  if (state.duration <= 0) return false;
  const left = state.duration - state.position;
  return left <= (state.isPaused ? PAUSED_END_MS : END_MARGIN_MS);
}
