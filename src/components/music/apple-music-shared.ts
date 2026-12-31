import { Component, type CSSProperties, type ReactNode } from "react";
import type { AppleMusicPlaylist, AppleMusicSong } from "./lrc";

export interface MusicEngine {
  playlist: AppleMusicSong[];
  currentIndex: number;
  isPlaying: boolean;
  isShuffle: boolean;
  repeatMode: "all" | "one" | "off";
  activePlaylistId?: string;
  browseList?: AppleMusicSong[];
  browsePlaylistId?: string;
  playlistSongs?: Record<string, AppleMusicSong[]>;
  refreshPlaylistDynamic?: (id: string) => Promise<number>;
  startDynamicRefresh?: (force?: boolean) => void;
  playBrowseSong?: (index: number) => void;
  audio: HTMLAudioElement;
  loadSong: (index: number, autoPlay?: boolean) => void;
  togglePlay: () => void;
  prevSong: () => void;
  nextSong: (auto?: boolean) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  reorderPlaylist: (fromIndex: number, toIndex: number) => void;
}

export interface AppleMusicPlayerProps {
  list: AppleMusicSong[];
  playlists: AppleMusicPlaylist[];
  playlistCounts: Record<string, number>;
  playlistSongs: Record<string, AppleMusicSong[]>;
  onClose?: () => void;
}

export const FALLBACK_COVER = "/favicon.svg";

/* 背景流体画布依赖 WebGL，失败时只丢背景、不能拖垮整个全屏播放器 */
export class BackgroundBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {}
  render() { return this.state.failed ? null : this.props.children; }
}

/* LYRIC_STYLE 必须是模块级常量（原因见 lrc.ts 共享配置注释） */
export const LYRIC_STYLE = {
  "--amll-lp-color": "var(--am-lp-fg)",
  "--amll-lp-font-size": "clamp(28px, min(3.2vw, 5.6vh), 72px)",
  "--amll-lp-hover-bg-color": "transparent",
} as CSSProperties;

/* Apple 歌词按钮的字形（来自 music.apple.com 的 lyrics-button） */
export const LYRIC_GLYPH_PATH =
  "M17.347 62.821c1.254 0 2.21-.572 3.705-1.933L31.78 51.26h18.443C58.943 51.26 64 46.13 64 37.504V14.956C64 6.33 58.944 1.179 50.223 1.179H13.777C5.057 1.179 0 6.322 0 14.956v22.548C0 46.137 5.27 51.26 13.456 51.26h.994v8.327c0 1.97 1.095 3.235 2.897 3.235zm-.108-39.64c0-3.71 2.79-6.37 6.53-6.37 4.18 0 6.89 3.383 6.89 7.694 0 7.102-5.871 11.086-9.19 11.086-.917 0-1.596-.593-1.596-1.43 0-.742.387-1.242 1.403-1.474 2.4-.587 4.629-2.31 5.53-4.606h-.407c-.823.983-2.108 1.318-3.512 1.318-3.417 0-5.648-2.669-5.648-6.217zm16.387 0c0-3.71 2.77-6.37 6.508-6.37 4.18 0 6.912 3.383 6.912 7.694 0 7.102-5.871 11.086-9.179 11.086-.928 0-1.617-.593-1.617-1.43 0-.742.39-1.242 1.392-1.474 2.436-.587 4.654-2.31 5.551-4.606h-.407c-.823.983-2.108 1.318-3.523 1.318-3.405 0-5.637-2.669-5.637-6.217z";

/* 隐藏歌词时显示的图标（Apple 歌词按钮） */
export const LYRIC_CLOSED_GLYPH_PATH =
  "m9.67 13.982-2.43 2.474c-.472.471-.79.675-1.145.675-.479 0-.623-.314-.623-1.012v-2.137H5.26c-1.406 0-1.915-.146-2.429-.42a2.88 2.88 0 0 1-1.192-1.192c-.274-.514-.421-1.024-.421-2.429V6.464c0-1.405.147-1.915.421-2.428a2.87 2.87 0 0 1 1.192-1.192c.514-.275 1.023-.421 2.429-.421h7.68c1.406 0 1.915.146 2.429.421a2.86 2.86 0 0 1 1.192 1.192c.274.513.421 1.023.421 2.428v3.477c0 1.405-.147 1.915-.421 2.429a2.87 2.87 0 0 1-1.192 1.192c-.514.274-1.023.42-2.429.42zm-.974-.957c.257-.261.608-.408.974-.408h3.27c1.076 0 1.426-.068 1.785-.26q.412-.22.631-.632c.192-.358.26-.709.26-1.784V6.464c0-1.075-.068-1.426-.26-1.784a1.5 1.5 0 0 0-.631-.631c-.359-.192-.709-.26-1.785-.26H5.26c-1.075 0-1.425.068-1.785.26a1.5 1.5 0 0 0-.631.631c-.192.358-.26.709-.26 1.784v3.477c0 1.075.068 1.426.26 1.784q.22.413.631.632c.36.192.71.26 1.785.26h.212c.754 0 1.365.611 1.365 1.365v.934zM5.422 8.01c0-.821.67-1.383 1.554-1.383.976 0 1.599.726 1.599 1.634 0 1.73-1.46 2.084-2.242 2.084-.222 0-.381-.148-.381-.329 0-.173.084-.294.372-.364.502-.12 1.005.028 1.274-.491h-.056c-.185.208-.483.242-.771.242-.837 0-1.349-.614-1.349-1.393m4.204 0c0-.821.669-1.383 1.553-1.383.976 0 1.6.726 1.6 1.634 0 1.73-1.46 2.084-2.242 2.084-.223 0-.381-.148-.381-.329 0-.173.084-.294.372-.364.502-.12 1.004.028 1.274-.491h-.056c-.186.208-.483.242-.772.242-.837 0-1.348-.614-1.348-1.393";

/** 同一首歌判定：对象本身、播放地址（内含歌曲 id）或歌名|歌手任一相同。
 *  随机队列顺序与歌单展示顺序不同、同一首歌在不同歌单里是不同对象，
 *  定位当前歌曲必须按身份找，不能按队列下标。 */
export function isSameSong(a?: AppleMusicSong | null, b?: AppleMusicSong | null): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.url && b.url && a.url === b.url) return true;
  return `${a.title}|${a.artist}` === `${b.title}|${b.artist}`;
}

export function getEngine(): MusicEngine | undefined {
  return (window as unknown as { globalMusicPlayer?: MusicEngine }).globalMusicPlayer;
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const min = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${min}:${s.toString().padStart(2, "0")}`;
}
