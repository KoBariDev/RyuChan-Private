'use client'

import { useWriteStore } from './stores/write-store'
import { AppToaster } from './components/app-toaster'
import { usePreviewStore } from './stores/preview-store'
import { WriteEditor } from './components/editor'
import { WriteSidebar } from './components/sidebar'
import { WriteActions } from './components/actions'
import { WritePreview } from './components/preview'
import { useEffect, useState } from 'react'
import { useLoadBlog } from './hooks/use-load-blog'

type WritePageProps = {
    categories?: string[]
}

export default function WritePage({ categories = [] }: WritePageProps) {
    const { form, cover, reset, loading } = useWriteStore()
    const { isPreview, closePreview } = usePreviewStore()
    const [slug, setSlug] = useState<string | null>(null)

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const s = params.get('slug')
        if (s) {
            setSlug(s)
        } else {
            reset()
        }
    }, [])

    useLoadBlog(slug || undefined)

    const coverPreviewUrl = cover ? (cover.type === 'url' ? cover.url : cover.previewUrl) : null

    return (
        <>
            <AppToaster />
            {isPreview ? (
                <WritePreview form={form} coverPreviewUrl={coverPreviewUrl} onClose={closePreview} slug={slug || undefined} />
            ) : (
                <>
                    <WriteActions />
                    {loading && slug ? (
                        <div className='flex flex-col md:flex-row h-full justify-center gap-5 px-4 md:px-6 pt-2 pb-12 animate-pulse' aria-label='正在加载文章'>
                            <div className='flex-1 max-w-3xl space-y-4 rounded-3xl bg-base-100 p-6 shadow-sm'>
                                <div className='h-10 w-2/3 rounded-xl bg-base-200' />
                                <div className='h-4 w-1/3 rounded-lg bg-base-200' />
                                <div className='space-y-3 pt-4'>
                                    {[...Array(8)].map((_, i) => (
                                        <div key={i} className='h-4 rounded-lg bg-base-200' style={{ width: `${92 - (i % 4) * 14}%` }} />
                                    ))}
                                </div>
                                <p className='pt-2 text-sm opacity-50'>正在加载文章…</p>
                            </div>
                            <div className='w-full md:w-80 space-y-4'>
                                <div className='h-44 rounded-3xl bg-base-100 shadow-sm' />
                                <div className='h-64 rounded-3xl bg-base-100 shadow-sm' />
                            </div>
                        </div>
                    ) : (
                        <div className='flex flex-col md:flex-row h-full w-full max-w-[1152px] mx-auto justify-center gap-6 px-4 pt-2 pb-12'>
                            <WriteEditor />
                            <WriteSidebar categories={categories} />
                        </div>
                    )}
                </>
            )}
        </>
    )
}
