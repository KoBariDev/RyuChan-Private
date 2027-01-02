'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef, useState } from 'react'

export const PHOTO_BATCH_SIZE = 24

/**
 * 分批渲染：先渲染一批，哨兵进入视口附近（提前 600px）再追加一批。
 * 照片再多，首屏 DOM 和图片请求都只跟一批有关。
 * resetKey 变化（切相册/排序/视图）时回到第一批。
 */
export function useIncremental(total: number, resetKey: string, batchSize = PHOTO_BATCH_SIZE) {
  const [count, setCount] = useState(batchSize)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const hasMore = count < total

  useEffect(() => {
    setCount(batchSize)
  }, [resetKey, batchSize])

  useEffect(() => {
    if (!hasMore) return
    const sentinel = sentinelRef.current
    if (!sentinel) return
    if (typeof IntersectionObserver === 'undefined') {
      setCount(total)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCount((prev) => Math.min(prev + batchSize, total))
        }
      },
      { rootMargin: '600px 0px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, count, total, batchSize])

  // 改时间定位时把目标照片所在批次展开，保证它已挂载可滚动过去
  const ensureVisible = (n: number) => setCount((prev) => Math.max(prev, Math.min(n, total)))

  return { count: Math.min(count, total), hasMore, sentinelRef, ensureVisible }
}

export function IncrementalSentinel({
  sentinelRef,
  hasMore,
  shown,
  total,
}: {
  sentinelRef: React.RefObject<HTMLDivElement | null>
  hasMore: boolean
  shown: number
  total: number
}) {
  if (!hasMore) return null
  return (
    <div ref={sentinelRef} className="flex items-center justify-center py-8 text-xs tabular-nums text-base-content/50" aria-hidden="true">
      {tc('album.loadingMore', { shown, total })}
    </div>
  )
}
