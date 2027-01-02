'use client'
import { tc } from "@/i18n/client"

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { LyricPlayer, BackgroundRender, type LyricPlayerRef } from "@applemusic-like-lyrics/react";
import type { LyricLine } from "@applemusic-like-lyrics/core";
import "@applemusic-like-lyrics/core/style.css";

import {
  LYRIC_OPTIMIZE_OPTIONS,
  LYRIC_POS_X_SPRING as POS_X_SPRING,
  LYRIC_POS_Y_SPRING as POS_Y_SPRING,
  LYRIC_SCALE_SPRING as SCALE_SPRING,
  coverForTexture,
  fetchLyricLines,
  highResCoverOf,
  snapLyricToTime,
  type AppleMusicPlaylist,
  type AppleMusicSong,
} from "./lrc";
import {
  CloseIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
  VolumeIcon,
} from "./icons";
import ProgressBar from "./ProgressBar";
import UpNextPanel from "./UpNextPanel";
import { cn } from "@/lib/utils";

import {
  FALLBACK_COVER, LYRIC_STYLE, formatTime, getEngine, isSameSong,
  type AppleMusicPlayerProps, type MusicEngine, BackgroundBoundary, LYRIC_GLYPH_PATH, LYRIC_CLOSED_GLYPH_PATH,
} from "./apple-music-shared";
import AppleMusicControls from "./AppleMusicControls";
export default function AppleMusicPlayer({
  list,
  playlists,
  playlistSongs,
  onClose,
}: AppleMusicPlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lyricPlayerRef = useRef<LyricPlayerRef>(null);

  const lastTimeRef = useRef(-1);
  const lastDurationRef = useRef(-1);
  const songKeyRef = useRef<string>("");
  const lyricReqRef = useRef<AbortController | null>(null);
  const draggingRef = useRef(false);
  const playingRefCurrentRef = useRef(false);
  const indexRefCurrentRef = useRef(0);
  const lastSentTimeRef = useRef(-1);
  const lyricScrollSnapRef = useRef<number | null>(null);
  const lyricsBeforeQueueRef = useRef(true);

  const [index, setIndex] = useState(0);
  const [song, setSong] = useState<AppleMusicSong>(list[0] ?? {
    url: "",
    cover: "",
    title: "",
    artist: "",
  });
  const [songs, setSongs] = useState<AppleMusicSong[]>(list);
  const [playlistId, setPlaylistId] = useState("all");
  /* 浏览歌单与播放队列分离：点 chips 只浏览，点具体歌曲才成为队列 */
  const [browseId, setBrowseId] = useState("all");
  const browseIdRef = useRef("all");
  browseIdRef.current = browseId;
  const [browseSongs, setBrowseSongs] = useState<AppleMusicSong[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"all" | "one" | "off">("all");
  const [volume, setVolume] = useState(1);
  /* 音量拖拽中的最新值：拖动时只写 audio.volume，松手才 setVolume，
   * 避免每次 pointermove 重渲染整个播放器（歌词/列表）拖慢滑块 */
  const volumeDragRef = useRef<number | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [lyricLines, setLyricLines] = useState<LyricLine[] | null>(null);
  const [lyricsState, setLyricsState] = useState<"idle" | "loading" | "ready" | "none">("idle");

  const [queueOpen, setQueueOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [locateNonce, setLocateNonce] = useState(0);
  const [showLyrics, setShowLyrics] = useState(true);

  const loadLyricsFor = useCallback(async (current: AppleMusicSong) => {
    lyricReqRef.current?.abort();
    const controller = new AbortController();
    lyricReqRef.current = controller;

    if (!current.url && !current.lrc) {
      setLyricLines(null);
      setLyricsState("none");
      return;
    }

    setLyricLines(null);
    setLyricsState("loading");

    const lines = await fetchLyricLines(current, controller.signal);
    if (controller.signal.aborted) return;
    const currentSong = getEngine()?.playlist[getEngine()?.currentIndex ?? -1];
    if (currentSong?.url !== current.url && currentSong?.lrc !== current.lrc) return;

    if (lines && lines.length > 0) {
      setLyricLines(lines);
      setLyricsState("ready");
    } else {
      setLyricLines(null);
      setLyricsState("none");
    }
  }, []);

  /** 当引擎的歌曲改变时同步 UI 状态 */
  const syncSong = useCallback(
    (eng: MusicEngine) => {
      const current = eng.playlist[eng.currentIndex];
      if (!current) return;
      setIndex(eng.currentIndex);
      setSong(current);
      const key = current.url || current.lrc || `${current.title}-${current.artist}`;
      if (key !== songKeyRef.current) {
        songKeyRef.current = key;
        void loadLyricsFor(current);
      }
      setShuffle(eng.isShuffle);
      setRepeat(eng.repeatMode);
      setPlaying(!eng.audio.paused);
      setPlaylistId(eng.activePlaylistId ?? "all");
    },
    [loadLyricsFor],
  );

  useEffect(() => {
    const eng = getEngine();
    if (eng) {
      setSongs(eng.playlist.length > 0 ? eng.playlist : list);
      setPlaylistId(eng.activePlaylistId ?? "all");
      setBrowseId(eng.activePlaylistId ?? "all");
      setVolume(eng.audio.volume);
      syncSong(eng);
    }

    let raf = 0;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const engine = getEngine();
      if (!engine || !engine.audio) return;

      const audio = engine.audio;

      // 同步歌曲变化（用于 client:only 初始挂载及事件兜底）
      if (songKeyRef.current === "") {
        syncSong(engine);
      }

      // 逐帧推进 AMLL 歌词动画（仅在毫秒变化时推进，避免无意义的重复写入）
      const amll = lyricPlayerRef.current?.lyricPlayer;
      if (amll) {
        const ms = Math.round(Math.max(0, audio.currentTime) * 1000);
        if (ms !== lastSentTimeRef.current) {
          lastSentTimeRef.current = ms;
          amll.setCurrentTime(ms);
        }

      }

      // 节流更新播放时间显示
      if (Math.abs(audio.currentTime - lastTimeRef.current) >= 0.25) {
        lastTimeRef.current = audio.currentTime;
        setTime(audio.currentTime);
      }
      const dur = audio.duration;
      if (Number.isFinite(dur) && Math.abs(dur - lastDurationRef.current) >= 1) {
        lastDurationRef.current = dur;
        setDuration(dur);
      }

      // 播放状态兜底
      const nowPlaying = !audio.paused;
      if (nowPlaying !== playingRefCurrentRef.current) {
        playingRefCurrentRef.current = nowPlaying;
        setPlaying(nowPlaying);
      }
      if (engine.currentIndex !== indexRefCurrentRef.current) {
        indexRefCurrentRef.current = engine.currentIndex;
        syncSong(engine);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [list, syncSong]);

  useEffect(() => {
    const eng = getEngine();
    if (eng) {
      playingRefCurrentRef.current = !eng.audio.paused;
      indexRefCurrentRef.current = eng.currentIndex;
    }
    return () => {
      lyricReqRef.current?.abort();
    };
  }, []);

  // 全屏占满整个视口：锁定页面滚动、隐藏站点导航栏/迷你播放器等浏览器外壳元素
  useEffect(() => {
    const body = document.body;
    body.classList.add("am-fullscreen-open");
    return () => {
      body.classList.remove("am-fullscreen-open");
    };
  }, []);

  // 引擎事件监听（快速响应）
  useEffect(() => {
    const onSongChange = () => {
      const eng = getEngine();
      if (eng) syncSong(eng);
    };
    const onPlayChange = () => {
      const eng = getEngine();
      if (eng) {
        setPlaying(!eng.audio.paused);
        setPlaylistId(eng.activePlaylistId ?? "all");
        setShuffle(eng.isShuffle);
        setRepeat(eng.repeatMode);
      }
    };
    const onControlChange = () => {
      const eng = getEngine();
      if (eng) {
        syncSong(eng);
        setSongs([...eng.playlist]);
      }
    };
    const onPlaylistChange = () => {
      const eng = getEngine();
      if (!eng) return;
      setSongs([...eng.playlist]);
      setBrowseSongs((prev) => {
        if (prev === null) return prev;
        const live = eng.playlistSongs?.[browseIdRef.current];
        return live?.length ? [...live] : prev;
      });
    };
    window.addEventListener("ryuchan:music:playlistchange", onPlaylistChange);
    window.addEventListener("ryuchan:music:songchange", onSongChange);
    window.addEventListener("ryuchan:music:playchange", onPlayChange);
    window.addEventListener("ryuchan:music:controlchange", onControlChange);
    return () => {
      window.removeEventListener("ryuchan:music:playlistchange", onPlaylistChange);
      window.removeEventListener("ryuchan:music:songchange", onSongChange);
      window.removeEventListener("ryuchan:music:playchange", onPlayChange);
      window.removeEventListener("ryuchan:music:controlchange", onControlChange);
    };
  }, [syncSong]);

  // 用户拖动/滚动歌词后，空闲一段时间自动回弹对齐到当前高亮歌词行
  useEffect(() => {
    const el = lyricPlayerRef.current?.wrapperEl;
    if (!el) return;
    const clear = () => {
      if (lyricScrollSnapRef.current !== null) {
        window.clearTimeout(lyricScrollSnapRef.current);
        lyricScrollSnapRef.current = null;
      }
    };
    const schedule = (delay: number) => {
      clear();
      lyricScrollSnapRef.current = window.setTimeout(() => {
        lyricScrollSnapRef.current = null;
        const amll = lyricPlayerRef.current?.lyricPlayer;
        if (amll) amll.setCurrentTime(amll.getCurrentTime(), true);
      }, delay);
    };
    const onWheel = () => schedule(1400);
    const onTouchMove = () => schedule(1400);
    const onTouchEnd = () => schedule(2000);
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      clear();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const togglePlay = useCallback(() => {
    getEngine()?.togglePlay();
  }, []);

  const seekTo = useCallback((sec: number) => {
    const eng = getEngine();
    if (!eng?.audio || !Number.isFinite(sec)) return;
    eng.audio.currentTime = Math.max(0, sec);
    snapLyricToTime(lyricPlayerRef.current?.lyricPlayer, sec * 1000);
    lastSentTimeRef.current = Math.max(0, Math.round(sec * 1000));
    setTime(sec);
  }, []);

  const browsingQueue = browseSongs === null || browseId === playlistId;
  const displaySongs = browsingQueue ? songs : browseSongs;
  /* 当前歌曲在展示列表中的下标按身份找：随机队列顺序与歌单顺序不同、
   * 浏览含当前歌曲的其他歌单时都对；看队列时优先队列下标（防同名重复歌错位） */
  const currentDisplayIndex = browsingQueue && isSameSong(displaySongs[index], song)
    ? index
    : displaySongs.findIndex((s) => isSameSong(s, song));

  /* 点定位按钮：在所看歌单里直接定位；不在则切回正在播放的歌单/队列再定位。
   * 搜索过滤会把当前歌曲滤掉，一并清搜索。滚动由 UpNextPanel 监听 locateNonce 做 */
  const locateCurrent = useCallback(() => {
    if (currentDisplayIndex < 0) {
      setBrowseId(playlistId);
      setBrowseSongs(null);
    }
    setSearch("");
    setLocateNonce((n) => n + 1);
  }, [currentDisplayIndex, playlistId]);

  const browsePlaylist = useCallback((id: string) => {
    setBrowseId(id);
    setSearch("");
    const eng = getEngine();
    // 切换歌单后台刷新该歌单（动态增量），列表先用引擎最新缓存展示
    if (id === "all") eng?.startDynamicRefresh?.(true);
    else eng?.refreshPlaylistDynamic?.(id);
    if (id === (eng?.activePlaylistId ?? "all")) {
      setBrowseSongs(null);
    } else {
      const live = eng?.playlistSongs?.[id];
      setBrowseSongs(live?.length ? [...live] : playlistSongs[id]?.length ? [...playlistSongs[id]] : []);
    }
  }, [playlistSongs]);

  const selectSong = useCallback((idx: number) => {
    const eng = getEngine();
    if (!eng) return;
    if (browseSongs !== null && browseId !== (eng.activePlaylistId ?? "all")) {
      eng.browseList = browseSongs;
      eng.browsePlaylistId = browseId;
      eng.playBrowseSong?.(idx);
      setSongs([...eng.playlist]);
      setPlaylistId(browseId);
      setBrowseSongs(null);
      setIndex(eng.currentIndex);
    } else {
      eng.loadSong(idx, true);
    }
  }, [browseSongs, browseId]);

  const reorderPlaylist = useCallback((fromIndex: number, toIndex: number) => {
    const eng = getEngine();
    if (!eng || fromIndex === toIndex) return;
    if (browseSongs !== null && browseId !== (eng.activePlaylistId ?? "all")) {
      const next = [...browseSongs];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setBrowseSongs(next);
      return;
    }
    eng.reorderPlaylist(fromIndex, toIndex);
    setSongs([...eng.playlist]);
    setIndex(eng.currentIndex);
  }, [browseSongs, browseId]);

  const toggleShuffle = useCallback(() => {
    const eng = getEngine();
    if (!eng) return;
    eng.toggleShuffle();
    setShuffle(eng.isShuffle);
    setRepeat(eng.repeatMode);
  }, []);

  const toggleRepeat = useCallback(() => {
    const eng = getEngine();
    if (!eng) return;
    eng.toggleRepeat();
    setShuffle(eng.isShuffle);
    setRepeat(eng.repeatMode);
  }, []);

  const handleLyricClick = useCallback(
    (startTime: number) => {
      if (Number.isFinite(startTime)) seekTo(startTime / 1000);
    },
    [seekTo],
  );

  const handleLyricLineClick = useCallback(
    (e: { line: { getLine: () => { startTime: number } } }) => {
      handleLyricClick(e.line.getLine().startTime);
    },
    [handleLyricClick],
  );

  const progress = duration > 0 ? time / duration : 0;
  const displayDuration = duration > 0 ? duration : 0;
  const playlistName = playlists.find((playlist) => playlist.id === browseId)?.name
    ?? playlists.find((playlist) => playlist.id === playlistId)?.name
    ?? playlists.find((playlist) => playlist.id === "all")?.name
    ?? tc("music.allMusic");

  /* QQ 音乐 CDN 存的封面是 300x300，全屏下会被放大到数百像素而发糊，这里换成高清源 */
  const coverHi = highResCoverOf(song.cover) || FALLBACK_COVER;

  const restoreLyricsAfterQueue = useCallback(() => {
    setQueueOpen(false);
    setShowLyrics(lyricsBeforeQueueRef.current);
  }, []);

  return createPortal(
    <div
      ref={rootRef}
      className="am-player-root fixed inset-0 z-[999] flex min-h-[100dvh] flex-col overflow-hidden bg-black"
    >
      {/* ====== 背景层：Apple「转盘」流体画布 ====== */}
      <div className="dt-platter pointer-events-none absolute inset-0">
        <BackgroundBoundary>
        <BackgroundRender
          album={coverForTexture(coverHi)}
          playing={playing}
          flowSpeed={2}
          fps={20}
          renderScale={0.35}
          hasLyric={lyricsState === "ready"}
        />
        </BackgroundBoundary>
      </div>
      {/* 前景可读性渐变 */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/50" />

      {/* ====== 顶栏：Apple 把关闭按钮固定在左上角 ====== */}
      <button
        type="button"
        onClick={onClose}
        title={tc("common.close")}
        aria-label={tc("common.close")}
        className="absolute left-5 top-5 z-20 grid h-9 w-9 place-items-center rounded-full text-[var(--am-fg)]/70 transition-colors hover:bg-white/10 hover:text-[var(--am-fg)] lg:h-8 lg:w-8"
      >
        <CloseIcon className="h-[18px] w-[18px]" />
      </button>
      <div className="am-view-toggle absolute bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-6 md:bottom-5 md:left-auto md:right-5 md:translate-x-0 md:gap-2 lg:bottom-5 lg:right-5">
        <button
          type="button"
          data-testid="lyrics-button"
          aria-label={tc("music.lyrics")}
          aria-pressed={showLyrics}
          title={showLyrics ? tc("music.hideLyrics") : tc("music.showLyrics")}
          onClick={() => {
            if (queueOpen) {
              restoreLyricsAfterQueue();
            } else {
              setShowLyrics((v) => !v);
            }
          }}
          className={cn(
            "grid h-11 w-11 place-items-center rounded-full transition-colors md:h-10 md:w-10 lg:h-10 lg:w-10",
            showLyrics
              ? "bg-white/15 text-[var(--am-fg)]"
              : "text-[var(--am-fg)]/70 hover:bg-white/10 hover:text-[var(--am-fg)]",
          )}
        >
          {showLyrics ? (
            <svg
              data-testid="invertible-mask-svg"
              className="pointer-events-none"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 36 36"
              width={36}
              height={36}
              role="presentation"
            >
              <mask data-testid="invertible-mask" id="am-lyrics-mask">
                <rect width="100%" height="100%" fill="white" />
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 64 64"
                  width={24}
                  height={24}
                  x={6}
                  y={6}
                  fill="black"
                >
                  <path d={LYRIC_GLYPH_PATH} />
                </svg>
              </mask>
              <rect data-testid="invertible-mask-rect" width="100%" height="100%" rx="18" fill="currentColor" mask="url(#am-lyrics-mask)" />
            </svg>
          ) : (
            <svg
              data-testid="lyrics-glyph"
              className="pointer-events-none h-[26px] w-[26px]"
              xmlns="http://www.w3.org/2000/svg"
              xmlSpace="preserve"
              fillRule="evenodd"
              strokeLinejoin="round"
              strokeMiterlimit={2}
              clipRule="evenodd"
              viewBox="0 0 18 18"
              role="presentation"
            >
              <path fill="currentColor" d={LYRIC_CLOSED_GLYPH_PATH} />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            if (queueOpen) {
              restoreLyricsAfterQueue();
              return;
            }
            lyricsBeforeQueueRef.current = showLyrics;
            setShowLyrics(false);
            setQueueOpen(true);
          }}
          aria-label={tc("music.queue")}
          aria-expanded={queueOpen}
          data-testid="up-next-button"
          className={cn(
            "grid h-11 w-11 place-items-center rounded-full transition-colors lg:h-10 lg:w-10",
            queueOpen
              ? "bg-white/15 text-white"
              : "text-white/80 hover:bg-white/10 hover:text-white",
          )}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 18 18">
            <path fill="currentColor" d="M2.634 5.537a.906.906 0 1 0 0-1.813.906.906 0 1 0 0 1.813m3.192-.325h9.865a.576.576 0 0 0 .585-.578.58.58 0 0 0-.585-.585H5.826a.574.574 0 0 0-.585.585c0 .325.253.578.585.578M2.634 9.906c.506 0 .91-.404.91-.91a.906.906 0 0 0-.91-.91.906.906 0 0 0-.91.91c0 .506.405.91.91.91m3.192-.325h9.865a.582.582 0 1 0 0-1.162H5.826a.57.57 0 0 0-.585.577c0 .325.253.585.585.585m-3.192 4.694a.91.91 0 1 0-.001-1.82.91.91 0 0 0 0 1.82zm3.192-.332h9.865a.576.576 0 0 0 .585-.577.58.58 0 0 0-.585-.585H5.826a.574.574 0 0 0-.585.585c0 .324.253.577.585.577" />
          </svg>
        </button>
      </div>

      {/* ====== 主体：controls | lyrics 两列网格（参考 Apple 全屏歌词弹层） ====== */}
      <div
        className={cn(
          "am-player-grid relative z-10 mx-auto flex-1",
          !showLyrics && !queueOpen && "am-player-no-lyrics",
          showLyrics && !queueOpen && "am-player-with-lyrics",
          queueOpen && "am-player-with-queue",
        )}
      >
        {/* 左列：artwork / metadata / scrubber / transport / volume */}
        <AppleMusicControls {...{ song, songs, index, playing, shuffle, repeat, volume, time, duration, displayDuration, coverHi, togglePlay, toggleShuffle, toggleRepeat, selectSong, seekTo, setVolume, volumeDragRef, getEngine, progress, draggingRef, setTime, lyricPlayerRef, lastSentTimeRef }} />

        {/* 右列：待播列表优先，其次显示歌词 */}
        {queueOpen ? (
          <section className="am-queue-col">
            <UpNextPanel
              songs={displaySongs}
              currentIndex={currentDisplayIndex}
              onLocateCurrent={locateCurrent}
              locateNonce={locateNonce}
              playlists={playlists.filter((pl) => pl.id === "all" || (playlistSongs[pl.id]?.length ?? 0) > 0)}
              browsePlaylistId={browseId}
              onBrowsePlaylist={browsePlaylist}
              search={search}
              onSearchChange={setSearch}
              onSelectSong={selectSong}
              onReorder={reorderPlaylist}
              onClose={restoreLyricsAfterQueue}
              playlistName={playlistName}
              className="am-queue-panel h-full w-full"
            />
          </section>
        ) : showLyrics && (
          <section className="am-lyrics-col">
          <div className="am-lyrics-inner h-full w-full">
            <LyricPlayer
              ref={lyricPlayerRef}
              lyricLines={lyricLines ?? undefined}
              playing={playing}
              alignPosition={0.4}
              wordFadeWidth={0.6}
              enableSpring
              enableBlur
              enableScale
              linePosYSpringParams={POS_Y_SPRING}
              linePosXSpringParams={POS_X_SPRING}
              lineScaleSpringParams={SCALE_SPRING}
              onLyricLineClick={handleLyricLineClick}
              optimizeOptions={LYRIC_OPTIMIZE_OPTIONS}
              className="h-full w-full px-4 lg:px-8"
              style={LYRIC_STYLE}
            />

            {/* 歌词占位状态 */}
            {lyricsState !== "ready" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 px-6 text-center">
                  <div
                    className={cn(
                      "text-sm font-bold tracking-wide opacity-70",
                      lyricsState === "loading" && "animate-pulse",
                    )}
                  >
                    {lyricsState === "loading" && tc("music.loadingLyrics")}
                    {lyricsState === "none" && tc("music.instrumental")}
                    {lyricsState === "idle" && tc("music.noLyrics")}
                  </div>
                </div>
              </div>
            )}
          </div>
          </section>
        )}
      </div>
      </div>,
    document.body,
  );
}