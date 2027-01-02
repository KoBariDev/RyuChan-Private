'use client'
import { tc, dateLocale } from '@/i18n/client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import Calendar from 'lucide-react/dist/esm/icons/calendar'
import { formatShortDate, photoKey, VARIANT_RATIO, type FlatPhoto, type LocateTarget } from './types'
import { SafeImage } from './safe-image'
import { CaptionEditDialog, CaptionEditor, EditBar } from './edit-bar'
import { IncrementalSentinel, useIncremental } from './use-incremental'

export interface ViewProps {
  items: FlatPhoto[]
  resetKey: string
  isEditMode: boolean
  onOpenIndex: (index: number) => void
  onDelete?: (item: FlatPhoto) => void
  onUpdateDescription?: (item: FlatPhoto, description: string, date?: string) => void
  /** 改日期后跟过去定位的照片 */
  locate?: LocateTarget | null
}

/** 改时间后：展开到目标批次 → 平滑滚动到卡片 → 主题色描边闪烁 */
function useLocatePhoto(items: FlatPhoto[], locate: LocateTarget | null | undefined, ensureVisible: (n: number) => void) {
  useEffect(() => {
    if (!locate) return
    const idx = items.findIndex((item) => photoKey(item) === locate.key)
    if (idx < 0) return
    ensureVisible(idx + 1)
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-photo-key="${locate.key}"]`)
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.classList.remove('album-locate-flash')
      void el.offsetWidth
      el.classList.add('album-locate-flash')
      window.setTimeout(() => el.classList.remove('album-locate-flash'), 2400)
    }, 380)
    return () => window.clearTimeout(t)
    // 只在 locate 变化时定位；items 是同一次提交的新顺序
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locate])
}

/* ---------------- 瀑布流 ---------------- */

const useColumnCount = () => {
  const [columns, setColumns] = useState(3)
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      if (w >= 1024) setColumns(3)
      else if (w >= 640) setColumns(2)
      else setColumns(1)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return columns
}

function MasonryCard({ item, index, isEditMode, onOpen, onDelete, onUpdateDescription }: {
  item: FlatPhoto
  index: number
  isEditMode: boolean
  onOpen: () => void
  onDelete?: (item: FlatPhoto) => void
  onUpdateDescription?: (item: FlatPhoto, description: string, date?: string) => void
}) {
  const [isEditingDesc, setIsEditingDesc] = useState(false)
  useEffect(() => {
    if (!isEditMode) setIsEditingDesc(false)
  }, [isEditMode])

  return (
    <motion.article
      data-photo-key={photoKey(item)}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.32), ease: 'easeOut' }}
      className={`group relative overflow-hidden rounded-3xl border border-base-200 bg-base-100/80 backdrop-blur-sm transition-all duration-300 ${
        !isEditingDesc ? 'hover:-translate-y-1 hover:shadow-xl' : ''
      }`}
    >
      <div onClick={onOpen} className="relative cursor-pointer overflow-hidden bg-base-200/50">
        <SafeImage
          src={item.url}
          alt={item.title || tc('album.photo')}
          className="block h-auto w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      {(item.title || item.description || item.date || isEditingDesc) && (
        <div className="px-4 py-3.5">
          {isEditingDesc && onUpdateDescription ? (
            <CaptionEditor
              item={item}
              onSave={(desc, date) => { onUpdateDescription(item, desc, date); setIsEditingDesc(false) }}
              onCancel={() => setIsEditingDesc(false)}
            />
          ) : (
            <div onClick={onOpen} className="cursor-pointer">
              {item.title && <p className="text-sm font-semibold leading-snug text-base-content">{item.title}</p>}
              {item.description && (
                <p className={`line-clamp-2 text-[13px] leading-relaxed text-base-content/75 ${item.title ? 'mt-1' : ''}`}>
                  {item.description}
                </p>
              )}
              {item.date && (
                <div className={`text-[11px] tabular-nums text-base-content/45 ${item.title || item.description ? 'mt-2' : ''}`}>
                  {formatShortDate(item.date)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {isEditMode && (
        <EditBar
          className="border-t border-base-200 bg-base-200/40 px-4 py-2.5"
          onEdit={onUpdateDescription ? () => setIsEditingDesc((prev) => !prev) : undefined}
          onDelete={onDelete ? () => onDelete(item) : undefined}
        />
      )}
    </motion.article>
  )
}

export function MasonryView({ items, resetKey, isEditMode, locate, onOpenIndex, onDelete, onUpdateDescription }: ViewProps) {
  const columnCount = useColumnCount()
  const { count: visibleCount, hasMore, sentinelRef, ensureVisible } = useIncremental(items.length, resetKey)
  useLocatePhoto(items, locate, ensureVisible)

  // 轮流分列，保持从左到右的阅读顺序
  const columns = useMemo(() => {
    const cols: Array<Array<{ item: FlatPhoto; flatIndex: number }>> = Array.from({ length: columnCount }, () => [])
    items.slice(0, visibleCount).forEach((item, flatIndex) => {
      cols[flatIndex % columnCount].push({ item, flatIndex })
    })
    return cols
  }, [items, columnCount, visibleCount])

  return (
    <>
      <div className="flex items-start gap-5">
        {columns.map((col, colIdx) => (
          <div key={colIdx} className="flex min-w-0 flex-1 flex-col gap-5">
            {col.map(({ item, flatIndex }) => (
              <MasonryCard
                key={`${item.albumId}-${item.photoIndex}-${item.url}`}
                item={item}
                index={flatIndex}
                isEditMode={isEditMode}
                onOpen={() => onOpenIndex(flatIndex)}
                onDelete={onDelete}
                onUpdateDescription={onUpdateDescription}
              />
            ))}
          </div>
        ))}
      </div>
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
    </>
  )
}

/* ---------------- 时间轴 ---------------- */

const formatMonthKey = (date?: string) => {
  if (!date) return tc('album.uncategorized')
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return tc('album.uncategorized')
  return new Intl.DateTimeFormat(dateLocale(), { year: 'numeric', month: '2-digit' }).format(d)
}

export function TimelineView({ items, resetKey, isEditMode, locate, onOpenIndex, onDelete, onUpdateDescription }: ViewProps) {
  const { count: visibleCount, hasMore, sentinelRef, ensureVisible } = useIncremental(items.length, resetKey, 20)
  useLocatePhoto(items, locate, ensureVisible)
  const [editingKey, setEditingKey] = useState<string | null>(null)

  const groups = useMemo(() => {
    const list: Array<{ monthLabel: string; entries: Array<{ item: FlatPhoto; flatIndex: number }> }> = []
    const groupMap = new Map<string, Array<{ item: FlatPhoto; flatIndex: number }>>()
    items.slice(0, visibleCount).forEach((item, flatIndex) => {
      const key = formatMonthKey(item.date)
      let arr = groupMap.get(key)
      if (!arr) {
        arr = []
        groupMap.set(key, arr)
        list.push({ monthLabel: key, entries: arr })
      }
      arr.push({ item, flatIndex })
    })
    return list
  }, [items, visibleCount])

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {groups.map((group) => (
        <section key={group.monthLabel} className="space-y-5">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold tabular-nums tracking-tight text-base-content">{group.monthLabel}</h2>
            <span className="h-px flex-1 bg-base-300/70" />
            <span className="text-xs tabular-nums text-base-content/50">{tc('album.monthPhotoCount', { count: group.entries.length })}</span>
          </div>

          <div className="relative ml-2 space-y-5 before:absolute before:bottom-3 before:left-0 before:top-3 before:w-px before:bg-gradient-to-b before:from-primary/50 before:via-base-300 before:to-transparent sm:ml-3">
            {group.entries.map(({ item, flatIndex }) => {
              const key = `${item.albumId}-${item.photoIndex}`
              const isEditing = editingKey === key
              return (
                <motion.article
                  key={key}
                  data-photo-key={photoKey(item)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(flatIndex * 0.04, 0.3), ease: 'easeOut' }}
                  className="relative pl-7 sm:pl-9"
                >
                  <span className="absolute left-0 top-6 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-primary bg-base-100 shadow-sm" />
                  <div className="overflow-hidden rounded-3xl border border-base-200 bg-base-100/80 p-4 backdrop-blur-sm transition-shadow duration-300 hover:shadow-lg sm:p-5">
                    {/* 图文间距与灯箱统一：gap-6 / lg:gap-12 同一节奏 */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center lg:gap-12">
                      <div
                        onClick={() => onOpenIndex(flatIndex)}
                        className="group relative w-full shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-base-200/50 md:w-72 lg:w-80"
                      >
                        <SafeImage
                          src={item.url}
                          alt={item.title || tc('album.photo')}
                          className="block max-h-72 w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs tabular-nums text-base-content/55">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formatShortDate(item.date)}</span>
                          </div>
                        </div>
                        {isEditing && onUpdateDescription ? (
                          <CaptionEditor
                            item={item}
                            onSave={(desc, date) => { onUpdateDescription(item, desc, date); setEditingKey(null) }}
                            onCancel={() => setEditingKey(null)}
                          />
                        ) : (
                          <>
                            {item.title && <p className="text-base font-semibold leading-snug text-base-content">{item.title}</p>}
                            {item.description ? (
                              <p className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/80">{item.description}</p>
                            ) : (
                              !item.title && <p className="text-xs italic text-base-content/40">{tc('album.noText')}</p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {isEditMode && (
                      <EditBar
                        className="mt-4 rounded-xl bg-base-200/50 px-3 py-2.5"
                        onEdit={onUpdateDescription ? () => setEditingKey(isEditing ? null : key) : undefined}
                        onDelete={onDelete ? () => onDelete(item) : undefined}
                      />
                    )}
                  </div>
                </motion.article>
              )
            })}
          </div>
        </section>
      ))}
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
    </div>
  )
}

/* ---------------- 摄影墙（等高行） ---------------- */

const TARGET_ROW_HEIGHT = 240

export function JustifiedView({ items, resetKey, isEditMode, locate, onOpenIndex, onDelete, onUpdateDescription }: ViewProps) {
  const [editingItem, setEditingItem] = useState<FlatPhoto | null>(null)
  const [ratios, setRatios] = useState<Record<string, number>>({})
  const { count: visibleCount, hasMore, sentinelRef, ensureVisible } = useIncremental(items.length, resetKey)
  useLocatePhoto(items, locate, ensureVisible)

  const handleImageLoad = (url: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget
    if (!naturalWidth || !naturalHeight) return
    const ratio = Math.min(Math.max(naturalWidth / naturalHeight, 0.55), 2.4)
    setRatios((prev) => (prev[url] === ratio ? prev : { ...prev, [url]: ratio }))
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {items.slice(0, visibleCount).map((item, idx) => {
          const ratio = ratios[item.url] ?? VARIANT_RATIO[item.variant] ?? 1.25
          return (
            <motion.div
              key={`${item.albumId}-${item.photoIndex}-${item.url}`}
              data-photo-key={photoKey(item)}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.25), ease: 'easeOut' }}
              onClick={() => onOpenIndex(idx)}
              style={{ flexGrow: ratio * 100, flexBasis: `${Math.round(ratio * TARGET_ROW_HEIGHT)}px` }}
              className="group relative h-52 cursor-pointer overflow-hidden rounded-2xl border border-base-200 bg-base-200/50 shadow-sm transition-shadow duration-300 hover:shadow-xl sm:h-60"
            >
              <SafeImage
                src={item.url}
                alt={item.title || tc('album.photo')}
                onLoad={(e) => handleImageLoad(item.url, e)}
                className="h-full w-full select-none object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div className={`pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/15 to-transparent p-3.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${isEditMode ? 'pb-12' : ''}`}>
                {item.title && <p className="line-clamp-1 text-sm font-medium text-white">{item.title}</p>}
                {item.description && <p className="line-clamp-2 text-xs leading-relaxed text-white/95">{item.description}</p>}
                {item.date && <span className="mt-1 text-[11px] tabular-nums text-white/70">{formatShortDate(item.date)}</span>}
              </div>
              {isEditMode && (
                <EditBar
                  className="absolute inset-x-0 bottom-0 z-10 border-t border-base-200/50 bg-base-100/70 px-3.5 py-2.5 backdrop-blur-md"
                  onEdit={onUpdateDescription ? () => setEditingItem(item) : undefined}
                  onDelete={onDelete ? () => onDelete(item) : undefined}
                />
              )}
            </motion.div>
          )
        })}
        <div className="pointer-events-none h-0 flex-grow-[10]" aria-hidden="true" />
      </div>
      <IncrementalSentinel sentinelRef={sentinelRef} hasMore={hasMore} shown={visibleCount} total={items.length} />
      {editingItem && onUpdateDescription && (
        <CaptionEditDialog
          item={editingItem}
          onSave={(desc, date) => onUpdateDescription(editingItem, desc, date)}
          onClose={() => setEditingItem(null)}
        />
      )}
    </>
  )
}
