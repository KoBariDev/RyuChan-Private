import type { AlbumItem, Photo } from '@/data/albums'

/** 展平后的一张照片：视图与灯箱共用，编辑操作靠 albumId + photoIndex 回到数据 */
export interface FlatPhoto {
  url: string
  albumId: string
  photoIndex: number
  photo: Photo
  title?: string
  description?: string
  /** 生效日期：单图 date 优先；存量无 date 的照片用旧相册日期兜底（相册本身不再有日期概念） */
  date?: string
  variant: Photo['variant']
}

export const VARIANT_RATIO: Record<string, number> = {
  '1x1': 1,
  '4x3': 4 / 3,
  '4x5': 4 / 5,
  '9x16': 9 / 16,
}

/**
 * 相册没有自己的日期：相册日期 = 相册内图片最早的生效日期，
 * 年份筛选/时间轴/排序全按图片日期推导，改最早那张的日期相册年份随之变。
 * 存量无单图 date 的照片以旧 album.date 兜底（字段保留往返不丢、不再暴露编辑），视觉不变。
 */
export function albumEarliestDate(album: AlbumItem): string | undefined {
  const dates = flattenAlbum(album)
    .map((item) => item.date)
    .filter((d): d is string => Boolean(d))
    .sort()
  return dates[0]
}

export function flattenAlbum(album: AlbumItem): FlatPhoto[] {
  return (album.photos || [])
    .map((photo, photoIndex) => ({
      url: photo.src,
      albumId: album.id,
      photoIndex,
      photo,
      title: photo.title,
      description: photo.description,
      date: photo.date || album.date,
      variant: photo.variant || '1x1',
    }))
    .filter((item) => item.url)
}

/** 照片稳定标识（改日期后数组下标不变，定位/高亮靠它找卡） */
export const photoKey = (item: FlatPhoto) => `${item.albumId}::${item.photoIndex}`

/** 改时间后要跟过去定位的照片（nonce 保证同一张反复改也触发） */
export interface LocateTarget {
  key: string
  nonce: number
}

/**
 * 顺序以时间为准：按生效日期（单图 date 优先、存量无 date 用旧相册日期兜底）排序，
 * 正序同日保持数组原顺序；倒序整体反转（同日也反转）——存量相册照片多为同日，
 * 只反转日期方向的话相册模式点倒序看不出任何变化。
 * 改单图日期即改位置，不做手动拖拽排序。
 */
export function sortByDate(items: FlatPhoto[], reversed: boolean): FlatPhoto[] {
  const dir = reversed ? -1 : 1
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const da = a.item.date || ''
      const db = b.item.date || ''
      if (da !== db) return (da < db ? -1 : 1) * dir
      return (a.index - b.index) * dir
    })
    .map(({ item }) => item)
}

/** 从日期串派生年份（年份筛选用），无效日期返回 null */
export const getYear = (date?: string): string | null => {
  if (!date) return null
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? null : String(d.getFullYear())
}

export const formatShortDate = (date?: string) => {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return date
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}.${month}.${day}`
}
