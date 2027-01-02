'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef, useState } from 'react'
import ImageOff from 'lucide-react/dist/esm/icons/image-off'
import { getThumbUrl } from './thumb-cache'

interface SafeImageProps {
  src: string
  alt?: string
  className?: string
  /** 显示宽度档位：网格 800、散落 640、灯箱缩略图条 160 */
  thumbWidth?: number
  /** 首屏关键图可关掉懒加载，默认等进入视口附近再请求 */
  eager?: boolean
  /** 生成队列插队（散落卡片等用户正盯着看的图） */
  priority?: boolean
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement>) => void
}

/** 淡入兜底：onLoad 万一没触发（缓存竞态/Safari 懒加载不触发），超时也把图显示出来 */
const FADE_FALLBACK_MS = 4000

const retrySrc = (src: string) => {
  if (src.startsWith('data:') || src.startsWith('blob:')) return src
  return `${src}${src.includes('?') ? '&' : '?'}_retry=1`
}

/**
 * 相册统一图片：进入视口附近才请求，显示的是客户端生成的小图
 * （见 thumb-cache，原图不进网格解码），加载淡入，失败重试一次后占位。
 */
export function SafeImage({ src, alt = tc('album.photo'), className, thumbWidth = 800, eager = false, priority = false, onLoad }: SafeImageProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [displaySrc, setDisplaySrc] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const holderRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    setFailed(false)
    setLoaded(false)
    setAttempt(0)
    setDisplaySrc(null)
  }, [src, thumbWidth])

  // 滚到视口附近（提前 600px）才开始取图：没滚到的照片连请求都不发
  useEffect(() => {
    if (displaySrc) return
    let cancelled = false
    const start = () => {
      getThumbUrl(src, thumbWidth, priority).then((url) => {
        if (!cancelled) setDisplaySrc(url)
      })
    }
    if (eager || typeof IntersectionObserver === 'undefined') {
      start()
      return () => { cancelled = true }
    }
    const holder = holderRef.current
    if (!holder) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          start()
        }
      },
      { rootMargin: '600px 0px' }
    )
    observer.observe(holder)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [src, thumbWidth, eager, priority, displaySrc])

  // 缓存图可能在 effect 执行前就 load 完，按 img.complete 兜底确认
  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [displaySrc, attempt])

  useEffect(() => {
    if (loaded || failed || !displaySrc) return
    const timer = window.setTimeout(() => setLoaded(true), FADE_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [loaded, failed, displaySrc])

  if (failed) {
    return (
      <span
        role="img"
        aria-label={tc('album.loadFailedAlt', { alt })}
        className={`flex aspect-[4/3] flex-col items-center justify-center gap-1.5 bg-base-200 text-base-content/40 ${className || ''}`}
      >
        <ImageOff className="h-5 w-5" />
        <span className="text-[11px]">{tc('album.imageLoadFailed')}</span>
      </span>
    )
  }

  if (!displaySrc) {
    // 占位保持与图片相同的类名尺寸，避免布局跳动
    return <span ref={holderRef} aria-hidden="true" className={`block bg-base-200/60 ${className || ''}`} />
  }

  return (
    <img
      key={attempt}
      ref={imgRef}
      src={attempt === 0 ? displaySrc : retrySrc(displaySrc)}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={(e) => {
        setLoaded(true)
        onLoad?.(e)
      }}
      onError={() => {
        if (attempt === 0) {
          setLoaded(false)
          setAttempt(1)
        } else {
          setFailed(true)
        }
      }}
      className={`transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className || ''}`}
    />
  )
}
