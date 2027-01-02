'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Calendar from 'lucide-react/dist/esm/icons/calendar'
import ChevronLeft from 'lucide-react/dist/esm/icons/chevron-left'
import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right'
import Expand from 'lucide-react/dist/esm/icons/expand'
import ImageOff from 'lucide-react/dist/esm/icons/image-off'
import Trash2 from 'lucide-react/dist/esm/icons/trash-2'
import X from 'lucide-react/dist/esm/icons/x'
import { formatShortDate, type FlatPhoto } from './types'
import { SafeImage } from './safe-image'
import { getThumbUrl } from './thumb-cache'

interface LightboxProps {
  items: FlatPhoto[]
  activeIndex: number | null
  isEditMode?: boolean
  onClose: () => void
  onChangeIndex: (index: number) => void
  /** 返回是否真删了（二次确认取消时为 false，灯箱不调整下标） */
  onDelete?: (item: FlatPhoto) => Promise<boolean>
}

/** 灯箱主图宽度档：够清晰，解码占用只有原图的约 1/9；原图走「查看原图」 */
const MAIN_WIDTH = 1600
/** 缩略图条只渲染当前图附近这么多张 */
const THUMB_WINDOW = 12

export function PhotoLightbox({ items, activeIndex, isEditMode = false, onClose, onChangeIndex, onDelete }: LightboxProps) {
  const thumbStripRef = useRef<HTMLDivElement>(null)
  const [mainSrc, setMainSrc] = useState<string | null>(null)
  const [mainFailed, setMainFailed] = useState(false)
  const touchRef = useRef<{ x: number; y: number } | null>(null)

  const isOpen = activeIndex !== null && items[activeIndex] !== undefined
  const currentItem = isOpen ? items[activeIndex] : null

  // 主图只挂当前一张中图，不预加载相邻原图；翻页时上一张随即卸载释放
  useEffect(() => {
    if (!currentItem) return
    let cancelled = false
    setMainFailed(false)
    setMainSrc(null)
    // 先拿网格同档小图垫底（多半已缓存，秒出），中图生成好再换上
    getThumbUrl(currentItem.url, 800).then((url) => {
      if (!cancelled) setMainSrc((prev) => prev ?? url)
    })
    getThumbUrl(currentItem.url, MAIN_WIDTH, true).then((url) => {
      if (!cancelled) setMainSrc(url)
    })
    return () => { cancelled = true }
  }, [currentItem?.url])

  useEffect(() => {
    if (!isOpen || activeIndex === null) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + items.length) % items.length)
      else if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % items.length)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, activeIndex, items.length, onClose, onChangeIndex])

  useEffect(() => {
    if (!isOpen || activeIndex === null || !thumbStripRef.current) return
    const activeThumb = thumbStripRef.current.querySelector<HTMLElement>(`[data-thumb-index="${activeIndex}"]`)
    activeThumb?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [isOpen, activeIndex])

  const step = (delta: number) => {
    if (activeIndex === null || items.length <= 1) return
    onChangeIndex((activeIndex + delta + items.length) % items.length)
  }

  return (
    <AnimatePresence>
      {isOpen && currentItem && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          onTouchStart={(e) => { touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
          onTouchEnd={(e) => {
            const start = touchRef.current
            touchRef.current = null
            if (!start) return
            const dx = e.changedTouches[0].clientX - start.x
            const dy = e.changedTouches[0].clientY - start.y
            if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
          }}
          className="fixed inset-0 z-[100] flex flex-col bg-black/85 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between px-4 py-4 text-white/80 sm:px-6" onClick={(e) => e.stopPropagation()}>
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium tabular-nums">
              {activeIndex + 1} / {items.length}
            </span>
            <div className="flex items-center gap-2">
              <a
                href={currentItem.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs text-white/90 transition-colors hover:bg-white/20"
                title={tc('album.viewOriginalTitle')}
              >
                <Expand className="h-3.5 w-3.5" />
                {tc('album.viewOriginal')}
              </a>
              {isEditMode && onDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    const deleted = await onDelete(currentItem)
                    if (!deleted) return
                    if (items.length <= 1) onClose()
                    else if (activeIndex >= items.length - 1) onChangeIndex(activeIndex - 1)
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-red-500/80 px-3.5 py-2 text-xs text-white transition-colors hover:bg-red-500"
                  title={tc('album.deleteThisPhoto')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {tc('common.delete')}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/90 transition-colors hover:bg-white/20"
                aria-label={tc('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-4 pb-4 md:px-14 lg:flex-row lg:gap-12">
            {items.length > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); step(-1) }}
                className="fixed left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/25 md:left-5"
                aria-label={tc('album.prevPhoto')}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <div className="flex min-h-0 flex-1 items-center justify-center" onClick={(e) => e.stopPropagation()}>
              {mainFailed ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 px-10 py-16 text-white/60">
                  <ImageOff className="h-8 w-8" />
                  <span className="text-sm">{tc('album.imageLoadFailed')}</span>
                </div>
              ) : mainSrc ? (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentItem.url}
                    src={mainSrc}
                    alt={currentItem.title || tc('album.photo')}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="max-h-[62vh] max-w-full select-none rounded-2xl object-contain shadow-2xl lg:max-h-[74vh]"
                    draggable={false}
                    decoding="async"
                    onError={() => setMainFailed(true)}
                  />
                </AnimatePresence>
              ) : (
                <span className="loading loading-infinity w-10 text-white/70" aria-label={tc('common.loading')} />
              )}
            </div>

            {(currentItem.title || currentItem.description || currentItem.date) && (
              <motion.div
                key={`caption-${currentItem.albumId}-${currentItem.photoIndex}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl shrink-0 rounded-2xl border border-white/15 bg-white/10 p-5 text-white backdrop-blur-md lg:w-80 lg:self-center"
              >
                {currentItem.date && (
                  <div className="mb-3 flex items-center gap-1.5 text-xs text-white/65">
                    <Calendar className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{formatShortDate(currentItem.date)}</span>
                  </div>
                )}
                {currentItem.title && <p className="text-base font-semibold leading-snug">{currentItem.title}</p>}
                {currentItem.description ? (
                  <p className={`whitespace-pre-wrap text-sm leading-relaxed text-white/90 ${currentItem.title ? 'mt-2' : ''}`}>
                    {currentItem.description}
                  </p>
                ) : (
                  !currentItem.title && <p className="text-xs text-white/45">{tc('album.noCaption')}</p>
                )}
              </motion.div>
            )}

            {items.length > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); step(1) }}
                className="fixed right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/25 md:right-5"
                aria-label={tc('album.nextPhoto')}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {items.length > 1 && (
            <div className="px-6 pb-5 pt-1" onClick={(e) => e.stopPropagation()}>
              <div ref={thumbStripRef} className="scrollbar-none mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto py-1">
                {/* 窗口化：只渲染当前图附近 ±12 张小图，两侧等宽占位撑滚动宽度 */}
                {activeIndex > THUMB_WINDOW && (
                  <div aria-hidden="true" className="shrink-0" style={{ width: (activeIndex - THUMB_WINDOW) * 56 - 8 }} />
                )}
                {items.slice(Math.max(0, activeIndex - THUMB_WINDOW), activeIndex + THUMB_WINDOW + 1).map((item, offset) => {
                  const idx = Math.max(0, activeIndex - THUMB_WINDOW) + offset
                  const isActive = idx === activeIndex
                  return (
                    <button
                      key={`${item.albumId}-${item.photoIndex}-${item.url}`}
                      type="button"
                      data-thumb-index={idx}
                      onClick={() => onChangeIndex(idx)}
                      className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-200 ${
                        isActive ? 'scale-105 border-white opacity-100 shadow-lg' : 'border-transparent opacity-45 hover:opacity-80'
                      }`}
                    >
                      <SafeImage src={item.url} alt="" thumbWidth={800} eager className="h-full w-full object-cover" />
                    </button>
                  )
                })}
                {items.length - (activeIndex + THUMB_WINDOW + 1) > 0 && (
                  <div aria-hidden="true" className="shrink-0" style={{ width: (items.length - activeIndex - THUMB_WINDOW - 1) * 56 - 8 }} />
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
