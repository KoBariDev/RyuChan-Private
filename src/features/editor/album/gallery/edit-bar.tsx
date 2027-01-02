'use client'
import { tc } from '@/i18n/client'

import { useState } from 'react'
import Check from 'lucide-react/dist/esm/icons/check'
import type { FlatPhoto } from './types'

/**
 * 编辑态单图操作条：与导航/友链/项目一致，卡片底部半透明条，
 * 左「编辑」右「删除」文字按钮（语义色、删除红色），编辑态常显。
 * pointer 事件全部 stopPropagation：散落卡片拖拽/点击打开大图都不会误触。
 */
export function EditBar({ onEdit, onDelete, className = '' }: {
  onEdit?: () => void
  onDelete?: () => void
  className?: string
}) {
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <div
      className={`flex items-center justify-between ${className}`}
      onPointerDown={stop}
      onPointerUp={stop}
      onClick={stop}
    >
      {onEdit ? (
        <button type="button" onClick={onEdit} className="px-1 py-0.5 text-xs font-medium text-primary transition-opacity hover:opacity-70">
          {tc('common.edit')}
        </button>
      ) : (
        <span />
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className="px-1 py-0.5 text-xs font-medium text-error transition-opacity hover:opacity-70">
          {tc('common.delete')}
        </button>
      )}
    </div>
  )
}

/**
 * 配文+日期编辑：顺序以时间为准，改日期即改这张图的位置，保存后视图跟过去定位。
 * 日期未动时不回传（undefined），不把兜底日期物化成单图 date。
 */
export function CaptionEditor({ item, onSave, onCancel }: {
  item: FlatPhoto
  onSave: (description: string, date?: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState(item.description || '')
  const [date, setDate] = useState(item.date || '')
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date)
  return (
    <div className="space-y-2">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={tc('album.captionPlaceholder')}
        rows={3}
        autoFocus
        className="w-full resize-none rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-xs leading-relaxed text-base-content focus:outline-none"
      />
      <label className="flex items-center gap-2 text-[11px] text-base-content/55">
        <span className="shrink-0">{tc('album.dateHint')}</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-base-300 bg-base-100 px-2 py-1 text-xs tabular-nums text-base-content focus:outline-none"
        />
      </label>
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="rounded-lg px-2.5 py-1 text-xs text-base-content/60 transition-colors hover:bg-base-200">
          {tc('common.cancel')}
        </button>
        <button
          type="button"
          disabled={!dateValid}
          onClick={() => onSave(draft.trim(), date !== (item.date || '') ? date : undefined)}
          className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs text-primary-content transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          <Check className="h-3 w-3" />
          {tc('common.ok')}
        </button>
      </div>
    </div>
  )
}

/**
 * 配文编辑弹窗：摄影墙/散落卡片内没有放编辑器的位置（散落卡内展开还会撑高越出舞台），
 * 点底部条「编辑」开这个主题弹窗，逻辑与内联编辑一致。
 */
export function CaptionEditDialog({ item, onSave, onClose }: {
  item: FlatPhoto
  onSave: (description: string, date?: string) => void
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-base-200 bg-base-100 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 truncate text-sm font-semibold text-base-content">{item.title || tc('album.editCaption')}</h3>
        <CaptionEditor
          item={item}
          onSave={(desc, date) => { onSave(desc, date); onClose() }}
          onCancel={onClose}
        />
      </div>
    </div>
  )
}
