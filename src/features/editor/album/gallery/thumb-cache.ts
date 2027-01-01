/**
 * 客户端缩略图：原图动辄 4900px 宽，网格里每张只显示约 400px，
 * 直接喂原图会让浏览器逐张解码整幅位图（单张约 80MB），照片一多
 * 移动端就杀标签页。图床不支持 URL 缩放参数，这里在浏览器里把
 * 原图缩成小图再显示，生成结果存 Cache Storage，之后打开秒出。
 *
 * 任一步失败（跨域无 CORS、解码失败等）都回退原图地址，
 * 保证任何图床都能用，只是没有内存收益。
 */

const CACHE_NAME = 'ryuchan-photo-thumbs-v1'
/** 同时生成的上限：每张生成时要短暂解码一幅原图，并发太高峰值内存大 */
const MAX_CONCURRENT = 4

const memoryCache = new Map<string, Promise<string>>()
let running = 0
const queue: Array<() => void> = []

function withSlot<T>(task: () => Promise<T>, priority = false): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = () => {
      running++
      task()
        .then(resolve, reject)
        .finally(() => {
          running--
          queue.shift()?.()
        })
    }
    if (running < MAX_CONCURRENT) run()
    // 灯箱主图/散落卡片是用户正盯着看的，插到队首，不等网格积压
    else if (priority) queue.unshift(run)
    else queue.push(run)
  })
}

const cacheKey = (src: string, width: number) =>
  `https://ryuchan-thumb.invalid/${width}/${encodeURIComponent(src)}`

async function readCache(src: string, width: number): Promise<string | null> {
  try {
    const cache = await caches.open(CACHE_NAME)
    const hit = await cache.match(cacheKey(src, width))
    if (!hit) return null
    return URL.createObjectURL(await hit.blob())
  } catch {
    return null
  }
}

async function writeCache(src: string, width: number, blob: Blob) {
  try {
    const cache = await caches.open(CACHE_NAME)
    await cache.put(
      cacheKey(src, width),
      new Response(blob, { headers: { 'Content-Type': blob.type } })
    )
  } catch {
    // 存不下（配额等）不影响本次显示
  }
}

async function generate(src: string, width: number): Promise<string> {
  const res = await fetch(src, { mode: 'cors' })
  if (!res.ok) throw new Error(`thumb fetch ${res.status}`)
  const blob = await res.blob()

  // 小档位直接缩放解码（不先整幅解码探尺寸，那正是要避开的开销）；
  // 大档位（灯箱中图）先探尺寸，原图本来就不大时直接用原图更清晰
  let targetHeight: number | undefined
  if (width > 800) {
    const probe = await createImageBitmap(blob)
    const { width: naturalWidth, height: naturalHeight } = probe
    probe.close()
    if (naturalWidth <= width * 1.25) return src
    targetHeight = Math.round((naturalHeight * width) / naturalWidth)
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob, {
      resizeWidth: width,
      ...(targetHeight ? { resizeHeight: targetHeight } : {}),
      resizeQuality: 'medium',
    })
  } catch {
    // 老浏览器不支持 resize 选项：整幅解码后用 canvas 缩
    bitmap = await createImageBitmap(blob)
  }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no 2d context')
    ctx.drawImage(bitmap, 0, 0)
    const out = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.82)
    )
    if (!out) throw new Error('encode failed')
    void writeCache(src, width, out)
    return URL.createObjectURL(out)
  } finally {
    bitmap.close()
  }
}

/** 这些来源不生成缩略图：本地预览、动图（缩了会冻住）、矢量图 */
function shouldSkip(src: string): boolean {
  return (
    !src ||
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    /\.(gif|svg)(\?|#|$)/i.test(src)
  )
}

/**
 * 取一张照片在指定宽度下的显示地址：命中缓存直接返回小图，
 * 未命中排队生成；失败回退原图。同一地址+宽度只生成一次。
 */
export function getThumbUrl(src: string, width: number, priority = false): Promise<string> {
  if (shouldSkip(src) || typeof window === 'undefined') return Promise.resolve(src)
  const key = `${width}:${src}`
  let pending = memoryCache.get(key)
  if (!pending) {
    pending = (async () => {
      const cached = await readCache(src, width)
      if (cached) return cached
      return withSlot(() => generate(src, width), priority)
    })().catch(() => src)
    memoryCache.set(key, pending)
  }
  return pending
}
