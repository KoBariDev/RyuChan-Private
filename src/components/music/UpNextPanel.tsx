import { tc } from "@/i18n/client"
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { usePointerReorder } from "./use-pointer-reorder";
import GripVertical from 'lucide-react/dist/esm/icons/grip-vertical';
import { matchesSongQuery, type AppleMusicPlaylist, type AppleMusicSong } from "./lrc";
import { CloseIcon, SearchIcon } from "./icons";
import { cn } from "@/lib/utils";

interface UpNextPanelProps {
  songs: AppleMusicSong[];
  currentIndex: number;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectSong: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onClose: () => void;
  playlistName: string;
  playlists?: AppleMusicPlaylist[];
  browsePlaylistId?: string;
  onBrowsePlaylist?: (id: string) => void;
  /** 点定位按钮：父组件处理切回播放队列/清搜索，并递增 locateNonce 触发滚动 */
  onLocateCurrent?: () => void;
  locateNonce?: number;
  className?: string;
}

export default function UpNextPanel({
  songs,
  currentIndex,
  search,
  onSearchChange,
  onSelectSong,
  onReorder,
  onClose,
  playlistName,
  playlists,
  browsePlaylistId,
  onBrowsePlaylist,
  onLocateCurrent,
  locateNonce = 0,
  className,
}: UpNextPanelProps) {
  const filtered = useMemo(() => {
    const entries = songs.map((song, originalIndex) => ({ song, originalIndex }));
    return entries.filter(({ song }) => matchesSongQuery(song, search));
  }, [songs, search]);

  const isCurrentSong = (originalIndex: number) => originalIndex === currentIndex;
  const listRef = useRef<HTMLDivElement>(null);
  const searching = search.trim().length > 0;

  // 拖拽需要稳定 key：按对象身份分配 uid，顺序变化时 DOM 行复用不重建
  const uidMap = useRef(new WeakMap<AppleMusicSong, number>());
  const uidSeq = useRef(0);
  const rowKey = (song: AppleMusicSong) => {
    let uid = uidMap.current.get(song);
    if (uid === undefined) {
      uid = ++uidSeq.current;
      uidMap.current.set(song, uid);
    }
    return uid;
  };

  // 列表（关闭后）重新打开时，自动定位到当前播放的歌曲，避免每次都从第一首开始找
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const current = list.querySelector<HTMLElement>('[data-current="true"]');
    if (!current) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = current.getBoundingClientRect();
    list.scrollTop += itemRect.top + itemRect.height / 2 - (listRect.top + listRect.height / 2);
  }, []);

  // 定位当前歌曲（参考 2025-blog 右下角准星按钮）：点击平滑滚动居中。
  // 当前歌曲按身份标记 data-current（随机顺序/浏览含当前歌曲的歌单都能找到）；
  // 不在所看歌单里时父组件先切回播放队列再递增 locateNonce，这里等渲染后滚动
  const scrollToCurrent = useCallback(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[data-current="true"]');
    if (!list || !current) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = current.getBoundingClientRect();
    const top = list.scrollTop + itemRect.top - listRect.top - list.clientHeight / 2 + itemRect.height / 2;
    list.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, []);

  const locateCurrent = () => {
    if (onLocateCurrent) onLocateCurrent();
    else scrollToCurrent();
  };

  useEffect(() => {
    if (!locateNonce) return;
    const raf = requestAnimationFrame(scrollToCurrent);
    return () => cancelAnimationFrame(raf);
  }, [locateNonce, scrollToCurrent]);

  // 长列表拖拽：pointer 直改 transform，松手提交一次（见 use-pointer-reorder）
  const startDrag = usePointerReorder({ listRef, onReorder });
  const selectSongRef = useRef(onSelectSong);
  selectSongRef.current = onSelectSong;
  const handleSelect = useCallback((index: number) => selectSongRef.current(index), []);

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-black/60 text-white shadow-2xl backdrop-blur-2xl",
        className,
      )}
    >
      <header className="am-noselect flex items-center justify-between gap-2 px-5 pt-5 pb-3">
        <div>
          <h2 className="text-base font-extrabold tracking-wide">{tc("music.upNext")}</h2>
          <p className="mt-0.5 text-[11px] text-white/45">{tc("music.fromPlaylist", { playlist: playlistName, count: songs.length })}</p>
        </div>
        <button
          type="button"
          aria-label={tc("music.closePlaylist")}
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </header>


      {/* 歌单选择：横向 chips，点歌单只浏览不切歌 */}
      {playlists && playlists.length > 1 && onBrowsePlaylist && (
        <div className="am-noselect flex shrink-0 gap-2 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onBrowsePlaylist(pl.id)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                pl.id === browsePlaylistId ? "bg-white text-black" : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white",
              )}
            >
              {pl.name}
            </button>
          ))}
        </div>
      )}

      {/* 搜索：输入过滤当前列表 */}
      <div className="shrink-0 px-5 pb-3">
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3 py-2">
          <SearchIcon className="h-3.5 w-3.5 shrink-0 text-white/50" />
          <input
            type="text" inputMode="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={tc("music.searchPlaceholder")}
            autoComplete="off"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
          />
        </div>
      </div>

      {/* 歌曲列表：右侧手柄 pointer 拖拽排序（长列表不走 layout 动画），搜索过滤时禁用拖拽 */}
      <div ref={listRef} className="am-queue-list am-noselect custom-music-scroll flex-1 overflow-y-auto px-3 pb-4" onDragStart={e => e.preventDefault()}>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 px-4 py-10 text-center text-sm text-white/40">
            {tc("music.noMatchingSongs")}
          </div>
        ) : (
          <ul className="space-y-1">
            {filtered.map(({ song, originalIndex }) => (
              <SongRow
                key={rowKey(song)}
                song={song}
                index={originalIndex}
                isActive={isCurrentSong(originalIndex)}
                draggable={!searching}
                onSelect={handleSelect}
                onDragStart={startDrag}
              />
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={locateCurrent}
        aria-label={tc("music.locateCurrent")}
        title={tc("music.locateCurrent")}
        className="absolute right-4 bottom-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/50 text-white shadow-md backdrop-blur transition active:scale-95 hover:bg-black/70"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
      </button>
    </div>
  );
}
interface SongRowProps {
  song: AppleMusicSong;
  index: number;
  isActive: boolean;
  draggable: boolean;
  onSelect: (index: number) => void;
  onDragStart: (e: React.PointerEvent, index: number) => void;
}

/* 行 UI：右侧 GripVertical 手柄拖拽（44px 触控区），点歌曲本体播放。
   memo 化：播放进度刷新时整表不重渲染，789 首也不卡 */
const SongRow = memo(function SongRow({ song, index, isActive, draggable, onSelect, onDragStart }: SongRowProps) {
  return (
    <li
      data-current={isActive ? "true" : "false"}
      data-drag-row={draggable || undefined}
      className={cn(
        "am-noselect am-queue-row relative flex items-center gap-1 rounded-xl border-b border-white/10 px-1.5 py-3.5",
        isActive ? "bg-white/10" : "hover:bg-white/5",
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(index)}
        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
      >
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white/10">
          {song.cover ? (
            <img src={song.cover} alt="" aria-hidden width={56} height={56} loading="lazy" decoding="async" className="h-full w-full object-cover" draggable={false} />
          ) : (
            <span className="block h-full w-full bg-white/5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-base font-semibold leading-tight", isActive ? "text-white" : "text-white/85")}>
            {song.title || "Unknown Title"}
          </p>
          <p className="mt-1 truncate text-sm text-white/45">{song.artist || "Unknown Artist"}</p>
        </div>
      </button>
      {draggable ? (
        <button
          type="button"
          onPointerDown={(e) => onDragStart(e, index)}
          title={tc("music.dragToSortTitle")}
          aria-label={tc("music.dragToSort")}
          className="am-noselect flex h-11 w-11 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-xl text-white/35 transition-colors hover:bg-white/10 hover:text-white/70 active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </button>
      ) : (
        <span className="w-11 shrink-0" aria-hidden />
      )}
    </li>
  );
});
