'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { AppToaster } from '../components/app-toaster'
import { confirmDialog } from '../components/confirm-dialog'
import { motion, AnimatePresence } from 'motion/react'
import Save from 'lucide-react/dist/esm/icons/save';
import Loader2 from 'lucide-react/dist/esm/icons/loader-2';
import ImageIcon from 'lucide-react/dist/esm/icons/image';
import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import ChevronUp from 'lucide-react/dist/esm/icons/chevron-up';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';
import Upload from 'lucide-react/dist/esm/icons/upload';
import Link from 'lucide-react/dist/esm/icons/link';
import Camera from 'lucide-react/dist/esm/icons/camera';
import Settings from 'lucide-react/dist/esm/icons/settings';
import Images from 'lucide-react/dist/esm/icons/images';
import ArrowLeft from 'lucide-react/dist/esm/icons/arrow-left';
import { useAlbumStore } from '@/stores/album-store'
import { useAuthStore } from '@/features/editor/hooks/use-auth'
import { detectVariant, detectVariantFromUrl } from '@/lib/photo-utils'
import { readFileAsText } from '@/lib/file-utils'
import { toast } from 'sonner'
import type { AlbumItem, Photo } from '@/data/albums'

import { AdminThumbnail, type Tab } from './album-admin-shared'
import { AlbumInfoTab, AlbumPhotosTab } from './album-admin-tabs'
export default function AlbumAdmin() {
  const {
    albums, adminAlbumId, isSaving, closeAdmin, saveAlbums,
    updateAlbum, addPhoto, addPhotos, updatePhoto, deletePhoto, reorderPhotos,
    deleteAlbum, addPendingPhoto,
  } = useAlbumStore()

  const { isAuth, setPrivateKey } = useAuthStore()

  const [activeTab, setActiveTab] = useState<Tab>('info')
  const [isOpen, setIsOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  // Icon search
  const [iconQuery, setIconQuery] = useState('')
  const [iconResults, setIconResults] = useState<string[]>([])
  const [iconSearching, setIconSearching] = useState(false)
  const iconTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const searchIconify = async (query: string) => {
    if (!query.trim()) { setIconResults([]); return }
    setIconSearching(true)
    try {
      const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(query)}&limit=20`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setIconResults((data.icons || []) as string[])
    } catch { setIconResults([]) }
    finally { setIconSearching(false) }
  }

  const handleIconInput = (val: string) => {
    setIconQuery(val)
    if (iconTimer.current) clearTimeout(iconTimer.current)
    iconTimer.current = setTimeout(() => searchIconify(val), 350)
  }

  // New photo form state
  const [urlInput, setUrlInput] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const keyInputRef = useRef<HTMLInputElement>(null)

  const album = albums.find((a) => a.id === adminAlbumId)
  const albumIndex = albums.findIndex((a) => a.id === adminAlbumId)
  const canEdit = albumIndex >= 0
  const photos = album?.photos || []
  // 增量渲染照片列表，避免图片多时全量 DOM 卡死/崩溃
  const [visiblePhotoCount, setVisiblePhotoCount] = useState(30)

  // Animate in when adminAlbumId changes
  useEffect(() => {
    if (adminAlbumId) {
      setIsOpen(true)
      setActiveTab('info')
      setDeleteConfirm(false)
    } else {
      setIsOpen(false)
    }
  }, [adminAlbumId])

  const handleClose = () => {
    setIsOpen(false)
    setTimeout(() => closeAdmin(), 300)
  }

  const handleSaveAndSync = async () => {
    if (!isAuth) {
      toast.error('请先导入密钥后再保存')
      keyInputRef.current?.click()
      return
    }
    await saveAlbums()
    handleClose()
  }

  const onChoosePrivateKey = async (file: File) => {
    try {
      const pem = await readFileAsText(file)
      setPrivateKey(pem)
      toast.success('密钥导入成功')
    } catch (e) {
      toast.error('无法读取文件')
    }
  }

  // Album field updaters
  const updateField = useCallback((field: keyof AlbumItem, value: string) => {
    if (!album || !canEdit) return
    updateAlbum(album.id, { ...album, [field]: value })
  }, [album, canEdit, updateAlbum])

  // Add photos from URL (supports multiple URLs separated by newlines)
  const handleAddUrl = async () => {
    if (!urlInput.trim() || !album || !canEdit) return

    const urls = urlInput.trim().split('\n').map(s => s.trim()).filter(Boolean)
    if (urls.length === 0) return

    // Immediately resolve names and add with a default variant to respond quickly
    const newPhotosItems: Photo[] = urls.map((url) => {
      let title = ''
      try {
        const urlObj = new URL(url)
        const filename = urlObj.pathname.split('/').pop() || ''
        const rawTitle = filename.replace(/\.[^/.]+$/, '')
        try {
          title = decodeURIComponent(rawTitle)
        } catch {
          title = rawTitle
        }
      } catch (e) {
        const filename = url.split('/').pop()?.split('?')[0] || ''
        const rawTitle = filename.replace(/\.[^/.]+$/, '')
        try {
          title = decodeURIComponent(rawTitle)
        } catch {
          title = rawTitle
        }
      }

      return {
        src: url,
        variant: '1x1', // Placeholder variant layout
        title: title || undefined
      }
    })

    if (newPhotosItems.length === 1) {
      addPhoto(album.id, newPhotosItems[0])
    } else {
      addPhotos(album.id, newPhotosItems)
    }

    setUrlInput('')
  }

  // Handle file uploads (including drag & drop)
  const processFiles = async (files: FileList | File[]) => {
    if (!album || !canEdit) return
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (fileArray.length === 0) return

    const toastId = toast.loading(`准备处理 ${fileArray.length} 张图片...`)
    const startIndex = photos.length

    // 限并发处理图片（一次全读会把内存打爆）；用 blob 预览地址代替
    // dataURL，避免原图 base64 常驻内存和 localStorage
    const newItems: Photo[] = new Array(fileArray.length)
    let cursor = 0
    const worker = async () => {
      while (cursor < fileArray.length) {
        const i = cursor++
        const file = fileArray[i]
        const previewUrl = URL.createObjectURL(file)
        const variant = await detectVariantFromUrl(previewUrl)
        const key = `${album.id}::${startIndex + i}`
        addPendingPhoto(key, { file, previewUrl })
        newItems[i] = {
          src: previewUrl,
          variant,
          title: file.name.replace(/\.[^.]+$/, '')
        } as Photo
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, fileArray.length) }, worker))

    toast.dismiss(toastId)
    addPhotos(album.id, newItems)
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files)
      e.target.value = ''
    }
  }

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragOver(true) }
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false) }
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) processFiles(e.dataTransfer.files)
  }

  // Delete photo
  const handleDeletePhoto = async (idx: number) => {
    if (!album || !canEdit) return
    if (await confirmDialog({ title: '删除这张照片？', confirmText: '删除', danger: true })) {
      deletePhoto(album.id, idx)
    }
  }

  // Delete entire album
  const handleDeleteAlbum = async () => {
    if (!album || !canEdit) return
    if (!deleteConfirm) { setDeleteConfirm(true); return }
    if (await confirmDialog({ title: `永久删除相册「${album.event || album.title || '未命名'}」？`, description: '相册及其所有照片将被删除，此操作不可撤销。', confirmText: '永久删除', danger: true })) {
      deleteAlbum(album.id)
      handleClose()
    }
  }

  if (!album) return null

  return (
    <>
      <AppToaster />
      <input
        ref={keyInputRef}
        type="file"
        accept=".pem"
        className="hidden"
        onChange={async e => {
          const f = e.target.files?.[0]
          if (f) await onChoosePrivateKey(f)
          if (e.currentTarget) e.currentTarget.value = ''
        }}
      />
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleClose}
            />

            {/* Slide-over panel */}
            <motion.div
              className="fixed right-0 top-0 h-full w-full max-w-lg bg-base-100 shadow-2xl z-50 flex flex-col border-l border-base-300"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-base-200 shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleClose}
                    className="btn btn-sm btn-ghost btn-circle"
                    title="关闭"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h2 className="text-lg font-bold">{album.event}</h2>
                    <p className="text-xs text-base-content/50">编辑相册</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDeleteAlbum}
                    className={`btn btn-sm gap-1.5 ${deleteConfirm ? 'btn-error' : 'btn-ghost text-error hover:bg-error/10'}`}
                  >
                    <Trash2 className="w-4 h-4" />
                    {deleteConfirm ? '确认删除' : '删除'}
                  </button>
                  <button
                    onClick={handleClose}
                    className="btn btn-sm btn-primary gap-1.5 shadow-lg shadow-primary/20 font-semibold"
                  >
                    完成
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-base-200 px-6 shrink-0">
                <button
                  onClick={() => { setActiveTab('info'); setDeleteConfirm(false) }}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'info'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-base-content/50 hover:text-base-content'
                    }`}
                >
                  <Settings className="w-4 h-4 inline mr-1.5" />
                  相册信息
                </button>
                <button
                  onClick={() => { setActiveTab('photos'); setDeleteConfirm(false) }}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'photos'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-base-content/50 hover:text-base-content'
                    }`}
                >
                  <Images className="w-4 h-4 inline mr-1.5" />
                  照片管理
                  <span className="ml-1.5 text-xs bg-base-200 px-1.5 py-0.5 rounded-full">
                    {photos.length}
                  </span>
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {activeTab === 'info' ? (
                  /* Album Info Tab */
                  <AlbumInfoTab {...{ album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, setDeleteConfirm, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, dragOver, handleDragOver, handleDragLeave, handleDrop, handleFileInput, fileInputRef, handleAddUrl, updatePhoto, deletePhoto, reorderPhotos, handleDeletePhoto, setIconResults, setIconQuery, addPendingPhoto }} />
                ) : (
                  <AlbumPhotosTab {...{ album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, setDeleteConfirm, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, dragOver, handleDragOver, handleDragLeave, handleDrop, handleFileInput, fileInputRef, handleAddUrl, updatePhoto, deletePhoto, reorderPhotos, handleDeletePhoto, setIconResults, setIconQuery, addPendingPhoto }} />
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-base-200 shrink-0 flex gap-3">
                <button
                  onClick={handleClose}
                  className="btn btn-ghost flex-1 rounded-xl"
                >
                  关闭（不保存）
                </button>
                <button
                  onClick={handleSaveAndSync}
                  disabled={isSaving}
                  className="btn btn-primary flex-1 gap-2 rounded-xl font-semibold shadow-lg shadow-primary/20"
                >
                  {isSaving ? (
                    <><Loader2 className="w-4 h-4 animate-spin" />保存中...</>
                  ) : (
                    <><Save className="w-4 h-4" />保存并同步</>
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}