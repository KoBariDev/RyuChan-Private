'use client'
import { tc } from '@/i18n/client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import ArrowDownWideNarrow from 'lucide-react/dist/esm/icons/arrow-down-wide-narrow'
import ArrowUpNarrowWide from 'lucide-react/dist/esm/icons/arrow-up-narrow-wide'
import CalendarDays from 'lucide-react/dist/esm/icons/calendar-days'
import Camera from 'lucide-react/dist/esm/icons/camera'
import Columns3 from 'lucide-react/dist/esm/icons/columns-3'
import Images from 'lucide-react/dist/esm/icons/images'
import Rows3 from 'lucide-react/dist/esm/icons/rows-3'
import Sparkles from 'lucide-react/dist/esm/icons/sparkles'
import { useAlbumStore } from '@/stores/album-store'
import { AppToaster } from '../../components/app-toaster'
import { confirmDialog } from '../../components/confirm-dialog'
import { generateAlbumId, type AlbumItem, type Photo } from '@/data/albums'
import { detectVariantFromUrl } from '@/lib/photo-utils'
import AlbumDialog, { type AlbumDialogState } from './album-dialog'
import UploadDialog, { type UploadSubmitPayload } from './upload-dialog'
import { flattenAlbum, getYear, photoKey, sortByDate, type FlatPhoto, type LocateTarget } from './types'
import { toast } from 'sonner'
import { MasonryView, TimelineView, JustifiedView } from './views'
import { ScatterView } from './scatter'
import { PhotoLightbox } from './lightbox'

type GalleryViewMode = 'timeline' | 'masonry' | 'justified' | 'scatter'

const VIEW_MODE_STORAGE_KEY = 'ryuchan-album-view-mode'

const VIEW_MODES: Array<{ id: GalleryViewMode; labelKey: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'timeline', labelKey: 'album.viewTimeline', icon: CalendarDays },
  { id: 'masonry', labelKey: 'album.viewMasonry', icon: Columns3 },
  { id: 'justified', labelKey: 'album.viewJustified', icon: Rows3 },
  { id: 'scatter', labelKey: 'album.viewScatter', icon: Sparkles },
]

interface Props {
  /** /photo-wall?id= 传入时预选该相册 */
  initialAlbumId?: string
}

/**
 * 相册页：相册 chips 切换 + 时间轴/瀑布流/摄影墙/散落四种视图 + 灯箱。
 * 编辑逻辑照 2025-blog：chips 旁新建/改名/删相册（主题弹窗+校验）、上传弹窗选/建相册、
 * 删图二次确认、取消编辑整体恢复；数据与保存走原有 album-store / .pem 链路。
 * 单图编辑/删除是卡片底部文字条（与导航/友链/项目一致）。
 */
export default function AlbumGallery({ initialAlbumId }: Props) {
  const {
    albums, isEditMode, addAlbum, updateAlbum, deleteAlbum, deletePhoto, updatePhoto,
    addPhotos, addPendingPhoto, uploadOpen, setUploadOpen,
  } = useAlbumStore()
  const [albumDialog, setAlbumDialog] = useState<AlbumDialogState>(null)
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(() => {
    if (initialAlbumId) return initialAlbumId
    // 静态构建时服务端拿不到 ?id=，客户端自己读（旧 /photo-wall?id= 链接继续有效）
    try {
      return new URLSearchParams(window.location.search).get('id') || ''
    } catch {
      return ''
    }
  })
  const [viewMode, setViewMode] = useState<GalleryViewMode>('timeline')
  const [selectedYear, setSelectedYear] = useState<string>('all')
  const [reversed, setReversed] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  // 改单图日期后要跟过去定位的照片
  const [locate, setLocate] = useState<LocateTarget | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY) as GalleryViewMode | null
      if (saved && VIEW_MODES.some((m) => m.id === saved)) setViewMode(saved)
    } catch {
      // ignore storage errors
    }
  }, [])

  // 选中相册不存在（首次进入/被删）时落到第一个
  const selectedAlbum = albums.find((a) => a.id === selectedAlbumId) || albums[0]

  const selectAlbum = (id: string) => {
    setSelectedAlbumId(id)
    setSelectedYear('all')
    setActiveIndex(null)
    // 同步地址栏，刷新/分享仍停在同一相册
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('id', id)
      window.history.replaceState(null, '', url)
    } catch {
      // ignore
    }
  }

  const handleChangeViewMode = (mode: GalleryViewMode) => {
    setViewMode(mode)
    setActiveIndex(null)
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode)
    } catch {
      // ignore storage errors
    }
  }

  // 年份口径：相册没有日期，按图片日期推导（相册日期=最早图片日期，见 albumEarliestDate；
  // 存量无单图 date 的照片用旧 album.date 兜底，见 flattenAlbum）。
  // 年份列表取全部相册，选中某年时跨相册展示该年照片；「全部」回到当前相册。
  const years = useMemo(() => {
    const set = new Set<string>()
    albums.forEach((album) =>
      flattenAlbum(album).forEach((item) => {
        const y = getYear(item.date)
        if (y) set.add(y)
      }),
    )
    return Array.from(set).sort((a, b) => Number(b) - Number(a))
  }, [albums])

  const items = useMemo<FlatPhoto[]>(() => {
    const flat =
      selectedYear === 'all'
        ? selectedAlbum
          ? flattenAlbum(selectedAlbum)
          : []
        : albums.flatMap((album) => flattenAlbum(album)).filter((item) => getYear(item.date) === selectedYear)
    // 顺序以时间为准（单图 date 优先、存量无 date 用旧相册日期兜底），正序/倒序是时间方向
    return sortByDate(flat, reversed)
  }, [albums, selectedAlbum, selectedYear, reversed])

  const selectYear = (year: string) => {
    setSelectedYear(year)
    setActiveIndex(null)
  }

  // 删图二次确认（四视图编辑条与灯箱共用）；保存前取消编辑可整体恢复，保存后才同步仓库。
  // 返回是否真删了，灯箱据此决定要不要调整当前下标
  const handleDeletePhoto = async (item: FlatPhoto): Promise<boolean> => {
    const name = item.title?.trim() || item.description?.trim() || tc('album.thisPhoto')
    const ok = await confirmDialog({
      title: tc('album.deletePhotoTitle', { name }),
      description: tc('album.deletePhotoDescription'),
      confirmText: tc('common.delete'),
      danger: true,
    })
    if (!ok) return false
    deletePhoto(item.albumId, item.photoIndex)
    return true
  }

  // 改配文/日期：日期变了这张图按时间移动位置，视图自动滚动定位过去并高亮；
  // 年份筛选下若移出当前年份，跟随切换到新年份（不让它凭空消失）
  const handleUpdateDescription = (item: FlatPhoto, description: string, date?: string) => {
    updatePhoto(item.albumId, item.photoIndex, {
      ...item.photo,
      description,
      ...(date ? { date } : {}),
    })
    if (!date) return
    const newYear = getYear(date)
    if (selectedYear !== 'all' && newYear && newYear !== selectedYear) {
      setSelectedYear(newYear)
      toast.info(tc('album.movedToYear', { year: newYear }))
    }
    setLocate({ key: photoKey(item), nonce: Date.now() })
  }

  const albumName = (album: AlbumItem) => album.event || album.title || tc('common.unnamed')

  const handleCreateAlbum = (name: string) => {
    const album: AlbumItem = {
      id: generateAlbumId(),
      // 相册无日期概念；date 字段保留作存量无单图 date 照片的兜底，新建填当天不暴露编辑
      date: new Date().toISOString().split('T')[0],
      event: name,
      title: '',
      description: '',
      icon: '📷',
      photos: [],
    }
    addAlbum(album)
    selectAlbum(album.id)
  }

  // 只改名：相册日期按最早图片日期推导，不单独编辑；旧 date 字段原样保留往返不丢
  const handleRenameAlbum = (albumId: string, name: string) => {
    const album = albums.find((a) => a.id === albumId)
    if (album) updateAlbum(albumId, { ...album, event: name })
  }

  // 删除相册连同其中照片一并删除（保存后生效，取消编辑可恢复）
  const handleDeleteAlbum = (albumId: string) => {
    deleteAlbum(albumId)
    const remaining = albums.filter((a) => a.id !== albumId)
    if (remaining[0]) selectAlbum(remaining[0].id)
    else setSelectedAlbumId('')
  }

  // 上传：可归入已有相册或当场新建（新建后切到该相册方便确认），每张图带自己的描述
  const handleUploadSubmit = async ({ images, albumId, newAlbumName }: UploadSubmitPayload) => {
    let targetAlbumId = albumId
    if (newAlbumName) {
      const album: AlbumItem = {
        id: generateAlbumId(),
        date: new Date().toISOString().split('T')[0],
        event: newAlbumName,
        title: '',
        description: '',
        icon: '📷',
        photos: [],
      }
      addAlbum(album)
      targetAlbumId = album.id
    }
    selectAlbum(targetAlbumId)

    const target = useAlbumStore.getState().albums.find((a) => a.id === targetAlbumId)
    const startIndex = target?.photos?.length ?? 0
    const today = new Date().toISOString().split('T')[0]

    // 限并发探比例（一次全读会把内存打爆）；blob 预览代替 dataURL
    const newPhotos: Photo[] = new Array(images.length)
    let cursor = 0
    const worker = async () => {
      while (cursor < images.length) {
        const i = cursor++
        const { file, previewUrl, description } = images[i]
        const variant = await detectVariantFromUrl(previewUrl)
        addPendingPhoto(`${targetAlbumId}::${startIndex + i}`, { file, previewUrl })
        newPhotos[i] = {
          src: previewUrl,
          variant,
          title: file.name.replace(/\.[^.]+$/, ''),
          description: description.trim() || undefined,
          date: today,
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, images.length) }, worker))
    addPhotos(targetAlbumId, newPhotos)
  }

  const editDialogs = (
    <>
      <AppToaster />
      <AlbumDialog
        state={albumDialog}
        existingNames={albums.map(albumName)}
        onClose={() => setAlbumDialog(null)}
        onCreate={handleCreateAlbum}
        onRename={handleRenameAlbum}
        onDelete={handleDeleteAlbum}
      />
      {uploadOpen && (
        <UploadDialog
          albums={albums}
          defaultAlbumId={selectedAlbum?.id ?? ''}
          onClose={() => setUploadOpen(false)}
          onSubmit={handleUploadSubmit}
        />
      )}
    </>
  )

  const chipClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs transition-all sm:px-3 ${
      active
        ? 'border-primary bg-primary text-primary-content shadow-sm'
        : 'border-base-200 bg-base-100/80 text-base-content/65 backdrop-blur-md hover:text-base-content'
    }`

  if (albums.length === 0) {
    return (
      <>
        <div className="py-20 text-center text-base-content/40">
          <Camera className="mx-auto mb-4 h-16 w-16 opacity-20" />
          <p className="text-lg">{tc('album.noAlbums')}</p>
          <p className="mt-1 text-sm">
            {isEditMode ? tc('album.noAlbumsEditHint') : tc('album.noAlbumsHint')}
          </p>
          {isEditMode && (
            <button type="button" onClick={() => setAlbumDialog({ kind: 'create' })} className={`${chipClass(false)} mt-4`}>
              ＋ {tc('album.newAlbum')}
            </button>
          )}
        </div>
        {editDialogs}
      </>
    )
  }

  const isScatter = viewMode === 'scatter'
  const resetKey = `${selectedAlbum?.id}|${selectedYear}|${viewMode}|${reversed}|${items.length}`
  const viewProps = {
    items,
    resetKey,
    isEditMode,
    locate,
    onOpenIndex: setActiveIndex,
    onDelete: handleDeletePhoto,
    onUpdateDescription: handleUpdateDescription,
  }

  return (
    <>
      <div className="pb-16">
        {/* 工具栏两行（z-40 恒在散落舞台之上）：
            桌面第一行视图切换+年份筛选+张数/顺序，第二行相册 chips+编辑操作；
            移动端照参考图：第一行视图切换整行四等分分段胶囊，第二行年份/张数/顺序
            与相册 chips、编辑操作同行横滑，不折三行、不遮挡。
            实现：移动端年份+相册包在同一个横滑容器里，桌面端该容器 display:contents，
            年份回到第一行右侧、相册独占第二行。 */}
        <div className="relative z-40 mb-6 flex flex-wrap items-center gap-2 sm:mb-8 sm:gap-x-3">
          <div className="order-1 flex w-full sm:w-auto">
          <div className="flex w-full items-center gap-1 rounded-full border border-base-200 bg-base-100/80 p-1 backdrop-blur-md sm:inline-flex sm:w-auto">
            {VIEW_MODES.map((mode) => {
              const Icon = mode.icon
              const isActive = viewMode === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChangeViewMode(mode.id)}
                  className={`relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:px-3 ${
                    isActive ? 'text-primary-content' : 'text-base-content/60 hover:text-base-content'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="album-view-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary shadow-sm"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tc(mode.labelKey)}</span>
                </button>
              )
            })}
          </div>
          </div>
          <div className="scrollbar-none order-2 flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 sm:contents">
          <div className="order-2 flex shrink-0 flex-nowrap items-center gap-2 sm:ml-auto">
            {years.length > 0 && (
              <>
                <button type="button" onClick={() => selectYear('all')} className={chipClass(selectedYear === 'all')}>
                  {tc('common.all')}
                </button>
                {years.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => selectYear(year)}
                    className={`${chipClass(selectedYear === year)} tabular-nums`}
                  >
                    {year}
                  </button>
                ))}
              </>
            )}
            <span className="ml-1 shrink-0 whitespace-nowrap text-xs tabular-nums text-base-content/55">
              {tc('album.photoCount', { count: items.length })}
            </span>
            {!isScatter && (
              <button
                type="button"
                onClick={() => setReversed((prev) => !prev)}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-base-200 bg-base-100/80 px-2.5 py-1.5 text-xs text-base-content/65 backdrop-blur-sm transition-colors hover:text-base-content sm:px-3"
              >
                {reversed ? <ArrowUpNarrowWide className="h-3.5 w-3.5" /> : <ArrowDownWideNarrow className="h-3.5 w-3.5" />}
                <span>{reversed ? tc('album.sortDesc') : tc('album.sortAsc')}</span>
              </button>
            )}
          </div>
          <div className="scrollbar-none order-3 flex shrink-0 flex-nowrap items-center gap-2 sm:w-full sm:overflow-x-auto sm:pb-0.5">
            <div className="flex w-max flex-nowrap items-center gap-2">
            {albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => selectAlbum(album.id)}
                className={chipClass(selectedYear === 'all' && selectedAlbum?.id === album.id)}
              >
                {album.icon && !album.icon.includes(':') ? (
                  <span className="shrink-0">{album.icon}</span>
                ) : (
                  <Images className="h-3.5 w-3.5 shrink-0" />
                )}
                {album.event || album.title || tc('common.unnamed')}
              </button>
            ))}
            {isEditMode && selectedYear === 'all' && selectedAlbum && (
              <>
                <button type="button" onClick={() => setAlbumDialog({ kind: 'create' })} className={chipClass(false)}>
                  ＋ {tc('album.newAlbum')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAlbumDialog({
                      kind: 'rename',
                      albumId: selectedAlbum.id,
                      name: albumName(selectedAlbum),
                    })
                  }
                  className={chipClass(false)}
                >
                  {tc('album.rename')}
                </button>
                <button
                  type="button"
                  onClick={() => setAlbumDialog({ kind: 'delete', albumId: selectedAlbum.id, name: albumName(selectedAlbum) })}
                  className={chipClass(false)}
                >
                  {tc('album.deleteAlbum')}
                </button>
              </>
            )}
            </div>
          </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="flex items-center justify-center pb-24 pt-10 text-center text-sm text-base-content/55">
            {selectedYear === 'all' ? tc('album.emptyAlbum') : tc('album.emptyYear', { year: selectedYear })}
          </div>
        ) : (
          <>
            {viewMode === 'timeline' && <TimelineView {...viewProps} />}
            {viewMode === 'masonry' && <MasonryView {...viewProps} />}
            {viewMode === 'justified' && <JustifiedView {...viewProps} />}
            {isScatter && (
              <ScatterView items={items} isEditMode={isEditMode} locate={locate} onOpenIndex={setActiveIndex} onDelete={handleDeletePhoto} onUpdateDescription={handleUpdateDescription} />
            )}
          </>
        )}
      </div>

      {editDialogs}
      <PhotoLightbox
        items={items}
        activeIndex={activeIndex}
        isEditMode={isEditMode}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={setActiveIndex}
        onDelete={handleDeletePhoto}
      />
    </>
  )
}
