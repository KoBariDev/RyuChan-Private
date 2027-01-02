'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import FolderPlus from 'lucide-react/dist/esm/icons/folder-plus'
import Plus from 'lucide-react/dist/esm/icons/plus'
import X from 'lucide-react/dist/esm/icons/x'
import type { AlbumItem } from '@/data/albums'
import { validateAlbumName } from './album-dialog'

export interface UploadImageItem {
  file: File
  previewUrl: string
  /** 该图自己的描述（逐张填写，或由统一描述一键填全部后再逐张改） */
  description: string
}

export interface UploadSubmitPayload {
  /** 已选文件与其预览地址（提交后预览地址归调用方管理，不再回收） */
  images: UploadImageItem[]
  albumId: string
  newAlbumName?: string
}

interface UploadDialogProps {
  albums: AlbumItem[]
  defaultAlbumId: string
  onClose: () => void
  onSubmit: (payload: UploadSubmitPayload) => void
}

/** 上传弹窗（照 2025-blog 并优化多图描述）：多选预览 + 归入已有相册或新建 + 逐张描述 */
export default function UploadDialog({ albums, defaultAlbumId, onClose, onSubmit }: UploadDialogProps) {
  const [sharedDescription, setSharedDescription] = useState('')
  const [images, setImages] = useState<UploadImageItem[]>([])
  const [albumId, setAlbumId] = useState(defaultAlbumId)
  const [isCreatingAlbum, setIsCreatingAlbum] = useState(albums.length === 0)
  const [newAlbumName, setNewAlbumName] = useState('')
  const [albumError, setAlbumError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const submittedRef = useRef(false)
  const imagesRef = useRef<UploadImageItem[]>([])
  imagesRef.current = images

  // 未提交就关闭时回收预览地址；提交后由相册数据持有
  useEffect(
    () => () => {
      if (!submittedRef.current) imagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl))
    },
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return
    if (files.some((file) => !file.type.startsWith('image/'))) {
      toast.error(tc('common.chooseImageFile'))
      return
    }
    // 继续添加是追加（2025-blog 原实现会替换已选，这里修正）；新图描述先空着，可用统一描述填
    setImages((prev) => [
      ...prev,
      ...files.map((file) => ({ file, previewUrl: URL.createObjectURL(file), description: '' })),
    ])
  }

  const removeImage = (previewUrl: string) => {
    URL.revokeObjectURL(previewUrl)
    setImages((prev) => prev.filter((image) => image.previewUrl !== previewUrl))
  }

  const setImageDescription = (previewUrl: string, description: string) => {
    setImages((prev) => prev.map((image) => (image.previewUrl === previewUrl ? { ...image, description } : image)))
  }

  // 一键把统一描述填到每张（覆盖逐张已填的），之后仍可逐张改
  const applySharedDescription = () => {
    setImages((prev) => prev.map((image) => ({ ...image, description: sharedDescription })))
  }

  const handleSubmit = () => {
    if (images.length === 0) {
      toast.error(tc('album.selectAtLeastOne'))
      return
    }
    if (isCreatingAlbum) {
      const message = validateAlbumName(newAlbumName, albums.map((a) => a.event || a.title || ''))
      if (message) {
        setAlbumError(message)
        return
      }
    }
    submittedRef.current = true
    onSubmit({
      images,
      albumId,
      newAlbumName: isCreatingAlbum ? newAlbumName.trim() : undefined,
    })
    onClose()
  }

  const inputClass =
    'w-full rounded-xl border border-base-200 bg-base-100 px-3 py-2 text-sm text-base-content outline-none transition-colors placeholder:text-base-content/40 focus:border-primary'
  const ghostBtnClass =
    'shrink-0 rounded-lg border border-base-200 bg-base-100 px-3 py-2 text-xs text-base-content/70 transition-colors hover:border-primary/50 hover:text-base-content'

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={tc('album.uploadImages')}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-base-200 bg-base-100/95 text-base-content shadow-2xl backdrop-blur-xl">
        <div className="scrollbar-none min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <h2 className="text-xl font-bold">{tc('album.uploadImages')}</h2>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-base-content/70">{tc('album.selectImages')}</label>
              {images.length > 0 && <span className="text-xs tabular-nums text-base-content/55">{tc('album.selectedCount', { count: images.length })}</span>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileSelect} />

            {images.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex h-32 cursor-pointer items-center justify-center rounded-xl border border-dashed border-base-300 bg-base-100 transition-colors hover:border-primary hover:bg-primary/10"
              >
                <div className="text-center">
                  <Plus className="mx-auto mb-1 h-8 w-8 text-base-content/50" />
                  <p className="text-xs text-base-content/50">{tc('album.clickSelectImages')}</p>
                </div>
              </div>
            ) : (
              <>
                {/* 逐张描述：缩略图 + 文件名 + 自己的描述输入，列表内滚动 */}
                <ul className="scrollbar-none max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-0.5">
                  {images.map((image, index) => (
                    <li
                      key={image.previewUrl}
                      className="flex items-center gap-3 rounded-2xl border border-base-200 bg-base-100 p-2"
                    >
                      <img
                        src={image.previewUrl}
                        alt={image.file.name}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="mb-1 truncate text-xs text-base-content/55" title={image.file.name}>
                          {index + 1}. {image.file.name}
                        </p>
                        <input
                          type="text"
                          value={image.description}
                          onChange={(e) => setImageDescription(image.previewUrl, e.target.value)}
                          onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
                          placeholder={tc('album.imageDescriptionPlaceholder')}
                          aria-label={tc('album.imageDescriptionAria', { index: index + 1 })}
                          className="w-full rounded-lg border border-base-200 bg-base-100 px-2.5 py-1.5 text-sm text-base-content outline-none transition-colors placeholder:text-base-content/40 focus:border-primary"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(image.previewUrl)}
                        aria-label={tc('album.removeImageAria', { index: index + 1 })}
                        className="shrink-0 rounded-full p-1.5 text-base-content/45 transition-colors hover:bg-error/10 hover:text-error"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-base-content/55">{tc('album.eachDescriptionHint')}</span>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className={ghostBtnClass}>
                    {tc('album.addMore')}
                  </button>
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div>
              <label className="mb-2 block text-sm font-medium text-base-content/70">{tc('album.sharedDescription')}</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={sharedDescription}
                  onChange={(e) => setSharedDescription(e.target.value)}
                  placeholder={tc('album.sharedDescriptionPlaceholder')}
                  className={`${inputClass} min-w-0 flex-1`}
                />
                <button type="button" onClick={applySharedDescription} className={ghostBtnClass}>
                  {tc('album.applyToAll')}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-base-content/45">{tc('album.applyToAllHint')}</p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-base-content/70">{tc('album.targetAlbum')}</label>
            {isCreatingAlbum ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={newAlbumName}
                  onChange={(e) => {
                    setNewAlbumName(e.target.value)
                    setAlbumError('')
                  }}
                  placeholder={tc('album.newAlbumNamePlaceholder')}
                  className={`${inputClass} min-w-0 flex-1`}
                />
                {albums.length > 0 && (
                  <button type="button" onClick={() => setIsCreatingAlbum(false)} className={ghostBtnClass}>
                    {tc('album.cancelCreate')}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={`${inputClass} min-w-0 flex-1`}>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.event || album.title || tc('common.unnamed')}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => setIsCreatingAlbum(true)} className={`${ghostBtnClass} flex items-center gap-1`}>
                  <FolderPlus className="h-3.5 w-3.5" />
                  {tc('album.newAlbum')}
                </button>
              </div>
            )}
            {albumError && <p className="mt-2 text-xs text-error">{albumError}</p>}
          </div>
        </div>

        <div className="flex shrink-0 gap-3 border-t border-base-200 p-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content/65 transition-colors hover:text-base-content"
          >
            {tc('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-content transition-opacity hover:opacity-90"
          >
            {tc('album.confirmUpload')}
          </button>
        </div>
      </div>
    </div>
  )
}
