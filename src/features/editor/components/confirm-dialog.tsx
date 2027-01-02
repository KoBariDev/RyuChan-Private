'use client'

import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { tc } from '@/i18n/client'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

function ConfirmDialogView({ options, onClose }: { options: ConfirmOptions; onClose: (ok: boolean) => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const { title, description, confirmText = tc('common.ok'), cancelText = tc('common.cancel'), danger } = options

  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      // capture 阶段拦截，避免确认框盖在灯箱上时 Escape 连灯箱一起关
      if (e.key === 'Escape') { e.stopPropagation(); onClose(false) }
      if (e.key === 'Enter') { e.stopPropagation(); onClose(true) }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={() => onClose(false)}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-sm bg-base-100 rounded-[1.75rem] border border-base-200 shadow-2xl p-6 text-center animate-[confirm-pop_.18s_ease-out]"
        onClick={e => e.stopPropagation()}
      >
        <style>{`@keyframes confirm-pop{from{opacity:0;transform:scale(.94) translateY(6px)}to{opacity:1;transform:none}}`}</style>
        <div className={`mx-auto mb-4 w-12 h-12 rounded-2xl flex items-center justify-center ${danger ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'}`}>
          {danger ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>
          )}
        </div>
        <h3 className="text-base font-bold text-base-content leading-snug">{title}</h3>
        {description && <p className="mt-2 text-sm text-base-content/55 leading-relaxed">{description}</p>}
        <div className="flex gap-3 mt-6">
          <button ref={cancelRef} onClick={() => onClose(false)} className="btn btn-ghost flex-1 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            {cancelText}
          </button>
          <button
            onClick={() => onClose(true)}
            className={`btn flex-1 rounded-xl font-semibold text-white border-none ${danger ? 'bg-error hover:bg-error/85 shadow-lg shadow-error/20' : 'btn-primary shadow-lg shadow-primary/20'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

/** 全站共用确认弹窗，替代 window.confirm。居中显示，跟随主题。 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise(resolve => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const close = (ok: boolean) => {
      root.unmount()
      host.remove()
      resolve(ok)
    }
    root.render(<ConfirmDialogView options={options} onClose={close} />)
  })
}
