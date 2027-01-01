import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AlbumItem, Photo } from '@/data/albums'
import { albums as defaultAlbums } from '@/data/albums'
import { saveAlbumsToGitHub } from '@/lib/album-service'
import { toast } from 'sonner'


interface PendingPhotoEntry {
  file: File
  previewUrl: string
}

interface AlbumStore {
  albums: AlbumItem[]
  isEditMode: boolean
  isSaving: boolean
  /** 进入编辑模式时的相册快照：取消编辑按 2025-blog 逻辑整体恢复 */
  editSnapshot: AlbumItem[] | null
  uploadOpen: boolean
  setUploadOpen: (open: boolean) => void
  cancelEdit: () => void

  // Track uploaded files that need to be pushed to GitHub on save
  // Key: "albumId::photoIndex"
  pendingPhotos: Record<string, PendingPhotoEntry>

  toggleEditMode: () => void
  enterEditMode: () => void
  exitEditMode: () => void
  saveAlbums: () => Promise<void>
  resetToDefaults: () => void

  // Album CRUD
  addAlbum: (album: AlbumItem) => void
  updateAlbum: (id: string, album: AlbumItem) => void
  deleteAlbum: (id: string) => void

  // Photo CRUD
  addPhotos: (id: string, photos: Photo[], files?: File[]) => void
  updatePhoto: (id: string, photoIndex: number, photo: Photo, file?: File) => void
  deletePhoto: (id: string, photoIndex: number) => void

  // Pending photo tracking
  addPendingPhoto: (key: string, entry: PendingPhotoEntry) => void
  clearPendingPhotos: () => void
}

type PendingPhotos = Record<string, PendingPhotoEntry>

function remapPendingAfterDelete(pending: PendingPhotos, albumId: string, deletedIndex: number): PendingPhotos {
  const next: PendingPhotos = {}
  for (const [key, entry] of Object.entries(pending)) {
    const [id, idxStr] = key.split('::')
    const idx = Number(idxStr)
    if (id !== albumId || Number.isNaN(idx)) {
      next[key] = entry
    } else if (idx === deletedIndex) {
      URL.revokeObjectURL(entry.previewUrl)
    } else {
      next[`${id}::${idx > deletedIndex ? idx - 1 : idx}`] = entry
    }
  }
  return next
}

export const useAlbumStore = create<AlbumStore>()(
  persist(
    (set, get) => ({
      albums: defaultAlbums,
      isEditMode: false,
      isSaving: false,
      editSnapshot: null,
      uploadOpen: false,
      pendingPhotos: {},

      setUploadOpen: (open: boolean) => set({ uploadOpen: open }),

      toggleEditMode: () => {
        if (get().isEditMode) get().cancelEdit()
        else get().enterEditMode()
      },

      // 照 2025-blog：进入编辑先存快照，所有改动先落在本地状态，保存才同步仓库
      enterEditMode: () => {
        if (get().isEditMode) return
        set({
          isEditMode: true,
          editSnapshot: JSON.parse(JSON.stringify(get().albums)) as AlbumItem[],
        })
      },

      // 取消编辑整体恢复快照（含删相册/删图），待上传文件一并丢弃
      cancelEdit: () => {
        const { editSnapshot, pendingPhotos } = get()
        Object.values(pendingPhotos).forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl))
        set({
          ...(editSnapshot ? { albums: editSnapshot } : {}),
          isEditMode: false,
              uploadOpen: false,
          editSnapshot: null,
          pendingPhotos: {},
        })
      },

      exitEditMode: () => set({ isEditMode: false, uploadOpen: false }),

      saveAlbums: async () => {
        const { albums, pendingPhotos } = get()
        set({ isSaving: true })
        try {
          const savedAlbums = await saveAlbumsToGitHub(albums, pendingPhotos)
          // Clean up pending photo previews
          Object.values(pendingPhotos).forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl))
          set({
            albums: savedAlbums,
            isSaving: false,
            isEditMode: false,
                  uploadOpen: false,
            editSnapshot: null,
            pendingPhotos: {},
          })
        } catch (error: any) {
          set({ isSaving: false })
          console.error('GitHub sync failed:', error)
          toast.error('保存失败', {
            description: error.message || '发生了未知错误，请重试'
          })
        }
      },

      resetToDefaults: () => set({ albums: defaultAlbums }),

      addAlbum: (album: AlbumItem) => {
        set((state) => ({ albums: [...state.albums, album] }))
      },

      updateAlbum: (id: string, album: AlbumItem) => {
        set((state) => ({
          albums: state.albums.map((a) => (a.id === id ? album : a))
        }))
      },

      deleteAlbum: (id: string) => {
        set((state) => {
          const pendingPhotos = { ...state.pendingPhotos }
          for (const key of Object.keys(pendingPhotos)) {
            if (key.startsWith(`${id}::`)) {
              URL.revokeObjectURL(pendingPhotos[key].previewUrl)
              delete pendingPhotos[key]
            }
          }
          return { albums: state.albums.filter((a) => a.id !== id), pendingPhotos }
        })
      },

      addPhotos: (id: string, photos: Photo[], _files?: File[]) => {
        set((state) => ({
          albums: state.albums.map((a) => {
            if (a.id !== id) return a
            return { ...a, photos: [...(a.photos || []), ...photos] }
          })
        }))
        toast.success(`已添加 ${photos.length} 张照片`)
      },

      updatePhoto: (id: string, photoIndex: number, photo: Photo, _file?: File) => {
        set((state) => ({
          albums: state.albums.map((a) => {
            if (a.id !== id) return a
            const photos = [...(a.photos || [])]
            photos[photoIndex] = photo
            return { ...a, photos }
          })
        }))
      },

      deletePhoto: (id: string, photoIndex: number) => {
        set((state) => ({
          albums: state.albums.map((a) => {
            if (a.id !== id) return a
            return { ...a, photos: (a.photos || []).filter((_, i) => i !== photoIndex) }
          }),
          // 待上传文件按下标登记，删图后同步重排，避免保存时把文件写到别的照片上
          pendingPhotos: remapPendingAfterDelete(state.pendingPhotos, id, photoIndex),
        }))
      },

      hasUnsavedChanges: () => {
        const { albums } = get()
        return JSON.stringify(albums) !== JSON.stringify(defaultAlbums)
      },

      addPendingPhoto: (key: string, entry: PendingPhotoEntry) => {
        set((state) => ({
          pendingPhotos: { ...state.pendingPhotos, [key]: entry }
        }))
      },

      clearPendingPhotos: () => {
        const { pendingPhotos } = get()
        Object.values(pendingPhotos).forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl))
        set({ pendingPhotos: {} })
      },
    }),
    {
      name: 'album-store-v3',
      // 不持久化待上传照片的 data:/blob: 地址：原图 dataURL 会撑爆
      // localStorage 配额（约 5MB）导致崩溃；待上传文件本就不跨刷新保存
      partialize: (state) => ({
        albums: state.albums.map((a) => ({
          ...a,
          photos: (a.photos || []).map((p) =>
            p.src.startsWith('data:') || p.src.startsWith('blob:') ? { ...p, src: '' } : p
          ),
        })),
      }),
      merge: (persisted, current) => {
        const persistedAlbums = (persisted as { albums?: AlbumItem[] })?.albums

        // Use persisted data as the source of truth once the user has made edits.
        // Avoids duplicates when albums are renamed (old event name in defaults
        // would otherwise be re-added as a separate album).
        if (persistedAlbums && persistedAlbums.length > 0) {
          const currentAlbums = current.albums || []

          const defaultById = new Map<string, AlbumItem>()
          for (const a of currentAlbums) { defaultById.set(a.id, a) }

          const merged: AlbumItem[] = persistedAlbums.map((a) => {
            const def = defaultById.get(a.id)
            if (def?.photos?.length && (!a.photos || a.photos.length === 0)) {
              return { ...a, photos: [...def.photos] }
            }
            return a
          })

          return { ...current, albums: merged }
        }

        return current
      },
    }
  )
)
