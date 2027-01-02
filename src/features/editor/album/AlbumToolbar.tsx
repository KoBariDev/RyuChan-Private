'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef } from 'react'
import { useAlbumStore } from '@/stores/album-store'
import { useAuthStore } from '@/features/editor/hooks/use-auth'
import { readFileAsText } from '@/lib/file-utils'
import { toast } from 'sonner'

/**
 * 相册编辑工具栏（照 2025-blog 的 EditToolbar 逻辑）：
 * 非编辑态只有「编辑」（Ctrl/Cmd+, 也可进入）；编辑态 取消 / 上传 / 保存，
 * 未导入密钥时保存按钮显示「导入密钥」，选完 .pem 自动继续保存。
 * 取消整体恢复进入编辑时的快照；新建/改名/删相册在相册 chips 旁。
 */
export default function AlbumToolbar() {
  const { isEditMode, isSaving, enterEditMode, cancelEdit, saveAlbums, setUploadOpen } = useAlbumStore()
  const { isAuth, setPrivateKey } = useAuthStore()
  const keyInputRef = useRef<HTMLInputElement>(null)
  const pendingSaveRef = useRef(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isEditMode && (e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault()
        enterEditMode()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isEditMode, enterEditMode])

  const handleSaveClick = async () => {
    if (!isAuth) {
      pendingSaveRef.current = true
      keyInputRef.current?.click()
      return
    }
    await saveAlbums()
  }

  const onChoosePrivateKey = async (file: File) => {
    try {
      const pem = await readFileAsText(file)
      await setPrivateKey(pem)
      toast.success(tc('common.keyImportSuccess'))
      if (pendingSaveRef.current) {
        pendingSaveRef.current = false
        await saveAlbums()
      }
    } catch {
      toast.error(tc('common.readFileFailed'))
    }
  }

  if (!isEditMode) {
    return (
      <button
        onClick={enterEditMode}
        className="btn btn-sm shrink-0 gap-2 rounded-xl border border-base-200 bg-base-100/80 font-semibold backdrop-blur-sm transition hover:brightness-105"
      >
        {tc('common.edit')}
      </button>
    )
  }

  return (
    <>
      <input
        ref={keyInputRef}
        type="file"
        accept=".pem"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) await onChoosePrivateKey(f)
          if (e.currentTarget) e.currentTarget.value = ''
        }}
      />
      <div className="flex shrink-0 gap-2 sm:gap-3">
        <button
          onClick={cancelEdit}
          disabled={isSaving}
          className="btn btn-sm rounded-xl border border-base-200 bg-base-100/80 px-4 font-semibold sm:px-6"
        >
          {tc('common.cancel')}
        </button>
        <button
          onClick={() => setUploadOpen(true)}
          disabled={isSaving}
          className="btn btn-sm rounded-xl border border-base-200 bg-base-100/80 px-4 font-semibold sm:px-6"
        >
          {tc('common.upload')}
        </button>
        <button
          onClick={handleSaveClick}
          disabled={isSaving}
          className="btn btn-primary btn-sm rounded-xl px-4 font-semibold shadow-lg shadow-primary/20 sm:px-6"
        >
          {isSaving ? tc('common.saving') : isAuth ? tc('common.save') : tc('common.importKey')}
        </button>
      </div>
    </>
  )
}
