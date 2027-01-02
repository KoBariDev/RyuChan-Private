import { tc } from "@/i18n/client"
import {
  PauseIcon, PlayIcon, RepeatIcon, ShuffleIcon,
  SkipBackIcon, SkipForwardIcon, VolumeIcon,
} from "./icons";
import ProgressBar from "./ProgressBar";
import { FALLBACK_COVER, formatTime } from "./apple-music-shared";
import { coverForTexture, highResCoverOf, snapLyricToTime } from "./lrc";
import { cn } from "@/lib/utils";

/** 左列：封面 / 歌曲信息 / 进度条 / 控制按钮 / 音量（原 AppleMusicPlayer 内 JSX，机械抽出） */
export default function AppleMusicControls(ctx: any) {
  const { song, songs, index, playing, shuffle, repeat, volume, time, duration, displayDuration, coverHi, togglePlay, toggleShuffle, toggleRepeat, selectSong, seekTo, setVolume, volumeDragRef, getEngine, progress, draggingRef, setTime, lyricPlayerRef, lastSentTimeRef } = ctx;
  return (
        <section className="am-controls-col">
          {/* 封面 + radiosity 光晕 */}
          <div className="am-artwork relative">
            <div className="absolute -inset-x-24 -inset-y-16" aria-hidden>
              <div
                className="h-full w-full"
                style={{
                  background:
                    "radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,0.16), transparent 70%)",
                  filter: "blur(32px)",
                }}
              />
            </div>
            <img
              src={coverHi}
              alt={song.title || "cover"}
              data-paused={!playing}
              className="am-artwork-cover relative aspect-square w-full object-cover ring-1 ring-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
              draggable={false}
            />
          </div>

          {/* 歌曲信息 */}
          <div className="am-meta mt-0.5 w-full text-center">
            <h2 className="truncate text-xl font-extrabold tracking-tight md:text-2xl lg:text-[28px]">
              {song.title || "Unknown Title"}
            </h2>
            <p className="mt-1 truncate text-sm font-semibold text-[var(--am-fg)]/60">
              {song.album
                ? `${song.artist || "Unknown Artist"} — ${song.album}`
                : (song.artist || "Unknown Artist")}
            </p>
          </div>

          {/* 进度条（独立一行） + 时长信息（进度条下方一行，两端对齐） */}
          <div className="am-scrubber w-full">
            <ProgressBar
              value={progress}
              onSeekStart={() => {
                draggingRef.current = true;
              }}
              onSeek={(r) => {
                const eng = getEngine();
                const dur = Number(eng?.audio?.duration) || 0;
                if (eng?.audio && dur > 0) {
                  const t = r * dur;
                  eng.audio.currentTime = t;
                  setTime(t);
                  lyricPlayerRef.current?.lyricPlayer?.setCurrentTime(Math.max(0, Math.round(t * 1000)), true);
                  lastSentTimeRef.current = Math.max(0, Math.round(t * 1000));
                }
              }}
              onSeekEnd={() => {
                draggingRef.current = false;
                const eng = getEngine();
                if (eng?.audio) {
                  snapLyricToTime(lyricPlayerRef.current?.lyricPlayer, eng.audio.currentTime * 1000);
                  lastSentTimeRef.current = Math.round(eng.audio.currentTime * 1000);
                }
              }}
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-[var(--am-fg)]/80 tabular-nums">
              <span>{formatTime(time)}</span>
              <span>
                {displayDuration > 0 && time <= displayDuration
                  ? `-${formatTime(displayDuration - time)}`
                  : formatTime(displayDuration)}
              </span>
            </div>
          </div>

          {/* 控制按钮 */}
          <div className="am-transport flex items-center gap-5 md:gap-6">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={tc("music.shuffle")}
              aria-pressed={shuffle}
              className={cn(
                "grid h-9 w-16 place-items-center rounded-full transition-[background-color,color,transform] duration-150 hover:scale-105 active:scale-95",
                shuffle
                  ? "text-white drop-shadow-[0_0_18px_rgba(255,255,255,1)]"
                  : "text-white/35 hover:text-white/60",
              )}
            >
              <ShuffleIcon className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => getEngine()?.prevSong()}
              aria-label={tc("music.previous")}
              className="grid h-10 w-10 place-items-center rounded-full transition-transform hover:scale-110 active:scale-95"
            >
              <SkipBackIcon className="h-10 w-11" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? tc("music.pause") : tc("music.play")}
              className="grid h-16 w-16 place-items-center transition-transform hover:scale-105 active:scale-95 md:h-[72px] md:w-[72px]"
            >
              {playing ? (
                <PauseIcon className="h-10 w-11 md:h-11 md:w-12" />
              ) : (
                <PlayIcon className="ml-0.5 h-10 w-11 md:h-11 md:w-12" />
              )}
            </button>

            <button
              type="button"
              onClick={() => getEngine()?.nextSong(false)}
              aria-label={tc("music.next")}
              className="grid h-10 w-10 place-items-center rounded-full transition-transform hover:scale-110 active:scale-95"
            >
              <SkipForwardIcon className="h-10 w-11" />
            </button>

            <button
              type="button"
              onClick={toggleRepeat}
              aria-label={tc("music.repeatMode")}
              aria-pressed={repeat !== "off"}
              className={cn(
                "relative grid h-9 w-16 place-items-center rounded-full transition-[background-color,color,transform] duration-150 hover:scale-105 active:scale-95",
                repeat !== "off"
                  ? "text-white drop-shadow-[0_0_18px_rgba(255,255,255,1)]"
                  : "text-white/35 hover:text-white/60",
              )}
            >
              <RepeatIcon className="h-[18px] w-[18px]" />
              {repeat === "one" && (
                <span className="absolute right-0 top-0 grid h-4 w-4 place-items-center rounded-full bg-[var(--am-fg)] text-[11px] font-black leading-none text-[var(--am-fg-inv)]">
                  1
                </span>
              )}
            </button>
          </div>

          {/* 音量：与上方进度条同宽、同列对齐；轨道与进度条同高 */}
          <div className="am-volume mt-2 flex w-full items-center gap-2">
            <VolumeIcon className="h-4 w-4 shrink-0 opacity-60" />
            <ProgressBar
              className="flex-1"
              value={volume}
              onSeek={(r) => {
                const eng = getEngine();
                if (eng?.audio) {
                  eng.audio.volume = r;
                  volumeDragRef.current = r;
                }
              }}
              onSeekEnd={() => {
                if (volumeDragRef.current !== null) {
                  setVolume(volumeDragRef.current);
                  volumeDragRef.current = null;
                }
              }}
            />
          </div>
        </section>
  );
}
