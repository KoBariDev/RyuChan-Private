'use client'

import type { CSSProperties } from 'react'
import { Toaster } from 'sonner'

const icon = (path: React.ReactNode, className: string) => (
  <svg
    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={className}
  >
    {path}
  </svg>
)

/**
 * 全站统一提示：卡片跟随站点主题（base-100 玻璃底 + 主题色描边/图标），
 * 图标照 2025-blog，位置顶部居中避开右下迷你播放器。
 */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      duration={3000}
      visibleToasts={3}
      expand
      gap={8}
      icons={{
        success: icon(<><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>, 'text-success shrink-0'),
        info: icon(<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>, 'text-primary shrink-0'),
        warning: icon(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>, 'text-warning shrink-0'),
        error: icon(<><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></>, 'text-error shrink-0'),
        loading: icon(<path d="M21 12a9 9 0 1 1-6.219-8.56" />, 'text-primary shrink-0 animate-spin'),
      }}
      toastOptions={{
        className: '!bg-base-100/90 !text-base-content backdrop-blur-md border !border-primary/25 shadow-xl shadow-primary/10',
        style: { borderRadius: '14px', fontSize: '0.9rem', padding: '12px 16px', width: '100%' },
      }}
      style={{ '--border-radius': '14px' } as CSSProperties}
    />
  )
}
