// Spotify 공식 iFrame API (https://developer.spotify.com/documentation/embeds/references/iframe-api)
// 방문자가 LP 를 처음 펼칠 때 한 번만 불러옴. 펼치기 전에는 Spotify 로 아무것도 보내지 않음
// 스크립트 출처와 플레이어 iframe 출처는 next.config.ts 의 Content-Security-Policy 에 열어 둠

const SCRIPT_URL = 'https://open.spotify.com/embed/iframe-api/v1';

export interface PlaybackUpdate {
  playingURI: string;
  isPaused: boolean;
  isBuffering: boolean;
  duration: number;
  position: number;
}

export interface EmbedController {
  loadUri(uri: string): void;
  play(): void;
  pause(): void;
  togglePlay(): void;
  destroy(): void;
  addListener(event: 'playback_update', handler: (event: { data: PlaybackUpdate }) => void): void;
}

interface IFrameApi {
  createController(element: HTMLElement, options: { uri: string; height: number }, callback: (controller: EmbedController) => void): void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameApi) => void;
  }
}

let loading: Promise<IFrameApi> | null = null;

/** 스크립트를 한 번만 넣고, 준비되면 API 객체를 돌려줌. 실패하면 다음에 다시 시도할 수 있게 비움 */
export function loadSpotify() {
  loading ??= new Promise<IFrameApi>((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('Spotify 스크립트를 불러오지 못함'));
    };
    document.head.append(script);
  });
  return loading;
}
