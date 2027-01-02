'use client'
import { tc } from '@/i18n/client'

import { useEffect, useRef, useState } from 'react'
import Images from 'lucide-react/dist/esm/icons/images'
import Trash2 from 'lucide-react/dist/esm/icons/trash-2'

export type AlbumDialogState =
  | { kind: 'create' }
  | { kind: 'rename'; albumId: string; name: string }
  | { kind: 'delete'; albumId: string; name: string }
  | null

interface AlbumDialogProps {
  state: AlbumDialogState
  existingNames: string[]
  onClose: () => void
  onCreate: (name: string) => void
  onRename: (albumId: string, name: string) => void
  onDelete: (albumId: string) => void
}

/** 相册名称校验（与 2025-blog 一致）：非空 / 最多 30 字 / 不重名 */
export function validateAlbumName(value: string, existingNames: string[], selfName?: string): string {
  const trimmed = value.trim()
  if (!trimmed) return tc('album.nameRequired')
  if (trimmed.length > 30) return tc('album.nameTooLong')
  const duplicated = existingNames.some((n) => n === trimmed && n !== selfName)
  if (duplicated) return tc('album.nameDuplicated')
  return ''
}

/** 相册新建/改名/删除弹窗：语义色 + 圆角玻璃，替代系统 prompt/confirm（照 2025-blog）。
 *  相册没有日期：年份/时间轴按相册内图片最早日期推导，这里只改名。 */
export default function AlbumDialog({ state, existingNames, onClose, onCreate, onRename, onDelete }: AlbumDialogProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!state) return
    setName(state.kind === 'rename' ? state.name : '')
    setError('')
    if (state.kind !== 'delete') {
      const t = setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 120)
      return () => clearTimeout(t)
    }
  }, [state])

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, onClose])

  if (!state) return null

  const submit = () => {
    if (state.kind === 'delete') {
      onDelete(state.albumId)
      onClose()
      return
    }
    const message = validateAlbumName(name, existingNames, state.kind === 'rename' ? state.name : undefined)
    if (message) {
      setError(message)
      return
    }
    if (state.kind === 'create') onCreate(name.trim())
    else onRename(state.albumId, name.trim())
    onClose()
  }

  const title = state.kind === 'create' ? tc('album.newAlbum') : state.kind === 'rename' ? tc('album.renameAlbum') : tc('album.deleteAlbum')

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-3xl border border-base-200 bg-base-100/95 p-6 text-base-content shadow-2xl backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary">
            {state.kind === 'delete' ? <Trash2 className="h-4 w-4" /> : <Images className="h-4 w-4" />}
          </span>
          <h2 className="text-base font-semibold">{title}</h2>
        </div>

        {state.kind === 'delete' ? (
          <p className="text-sm leading-relaxed text-base-content/65">
            {tc('album.deleteAlbumConfirm', { name: state.name })}
          </p>
        ) : (
          <>
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
              }}
              placeholder={tc('album.namePlaceholder')}
              maxLength={40}
              className="w-full rounded-2xl border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content outline-none transition-colors placeholder:text-base-content/40 focus:border-primary"
            />
            {error && <p className="mt-2 text-xs text-error">{error}</p>}
          </>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-base-200 bg-base-100 px-4 py-2.5 text-sm text-base-content/65 transition-colors hover:text-base-content"
          >
            {tc('common.cancel')}
          </button>
          <button
            type="button"
            onClick={submit}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 ${
              state.kind === 'delete' ? 'bg-error text-error-content' : 'bg-primary text-primary-content'
            }`}
          >
            {state.kind === 'delete' ? tc('common.delete') : tc('common.ok')}
          </button>
        </div>
      </div>
    </div>
  )
}
