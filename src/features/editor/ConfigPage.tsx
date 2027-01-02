import { useState } from 'react'
import { AppToaster } from './components/app-toaster'
import { useConfigEditor } from './config/use-config-editor'
import { CATEGORIES, ICONS, type CategoryId } from './config/fields'
import { createConfigSections } from './config/sections'
import { tc } from '@/i18n/client'

export function ConfigPage() {
    const ed = useConfigEditor()
    const {
        configContent, currentTitleType, customPlaylistText, getCustomPlaylistSongs,
        handleFooterSocialChange, handleImageSelect, handleImportKey, handleSave,
        handleSetTitleType, handleSocialChange, imageInputRef, isAuth, isTempId,
        keyInputRef, loading, mode, onChoosePrivateKey, parsedConfig,
        removeFooterSocial, removePlaylistEntry, removeSocial, saving,
        selectedPlaylistId, setConfigContent, setCustomPlaylistText, setIsDirty,
        setMode, setMusicData, setMusicDataDirty, setSelectedPlaylistId,
        triggerImageUpload, updateConfigValue, updatePlaylistEntry,
        uploadTarget, uploadingImage,
    } = ed
    const [category, setCategory] = useState<CategoryId>('basic')
    const cfg = parsedConfig || {}
    const up = updateConfigValue
    const activeCat = CATEGORIES.find(c => c.id === category)!


    const { renderBasic, renderSocial, renderAppearance, renderLayout, renderPages, renderMusic, renderComments, renderRepo, renderStats } =
        createConfigSections({ ed, cfg, up, category, setCategory, activeCat, ...ed })

    const renderCategory = () => {
        switch (category) {
            case 'basic': return renderBasic()
            case 'social': return renderSocial()
            case 'appearance': return renderAppearance()
            case 'layout': return renderLayout()
            case 'pages': return renderPages()
            case 'music': return renderMusic()
            case 'comments': return renderComments()
            case 'stats': return renderStats()
            case 'repo': return renderRepo()
        }
    }

    /* ---------- 页面骨架：顶部操作栏 + 左侧分类栏 + 右侧共用卡片 ---------- */

    const topBar = (
        <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-base-200 bg-base-100/85 px-4 py-3 backdrop-blur-sm sm:px-5">
            <div className="flex items-center gap-3">
                <div className="join rounded-xl bg-base-200 p-1">
                    {(['visual', 'code'] as const).map(m => (
                        <button key={m} type="button" onClick={() => setMode(m)}
                            className={`join-item btn btn-sm border-none ${mode === m ? 'btn-primary shadow' : 'btn-ghost text-base-content/60'}`}>
                            {m === 'visual' ? tc('config.modeVisual') : tc('config.modeCode')}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex items-center gap-2.5">
                {!isAuth && (
                    <button type="button" onClick={handleImportKey}
                        className="btn btn-sm btn-ghost gap-1.5 rounded-xl bg-base-200" title={tc('config.verifyTitle')}>
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6" /><path d="m15.5 7.5 3 3L22 7l-3-3" /></svg>
                        {tc('config.verify')}
                    </button>
                )}
                <button type="button" onClick={handleSave} disabled={saving || loading || !isAuth}
                    className="btn btn-sm btn-primary rounded-xl px-6 shadow-lg shadow-primary/20">
                    {saving ? tc('config.saving') : tc('config.save')}
                </button>
            </div>
        </div>
    )

    return (
        <div className="mx-auto my-4 w-full max-w-5xl px-3 font-sans sm:px-4">
            <AppToaster />
            <input ref={keyInputRef} type="file" accept=".pem" className="hidden"
                onChange={async e => {
                    const f = e.target.files?.[0]
                    if (f) await onChoosePrivateKey(f)
                    if (e.currentTarget) e.currentTarget.value = ''
                }} />
            <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

            <div className="flex h-[calc(100dvh-6.5rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-base-300 bg-base-200 shadow-2xl">
                {topBar}
                <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                    {/* 左侧分类栏（与右侧同色阶，移动端变顶部横向 pill） */}
                    <aside className="scrollbar-none overscroll-contain shrink-0 border-base-300 bg-base-200 md:h-full md:w-48 md:overflow-y-auto md:border-r">
                        <div className="px-5 pb-2 pt-5 md:pb-4">
                            <div className="text-base font-bold">{tc('config.title')}</div>
                            <div className="mt-0.5 text-xs text-base-content/50">{tc('config.subtitle')}</div>
                        </div>
                        <nav className="scrollbar-none overscroll-contain flex gap-1.5 overflow-x-auto px-4 pb-4 md:flex-col md:overflow-visible md:px-3">
                            {CATEGORIES.map(c => (
                                <button key={c.id} type="button" onClick={() => setCategory(c.id)}
                                    className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 py-2 text-left text-sm transition-all md:rounded-xl ${
                                        category === c.id
                                            ? 'bg-primary font-semibold text-primary-content shadow-md shadow-primary/30'
                                            : 'text-base-content/65 hover:bg-base-300/60 hover:text-base-content'
                                    }`}>
                                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                        {ICONS[c.id]}
                                    </svg>
                                    {c.label}
                                </button>
                            ))}
                        </nav>
                    </aside>

                    {/* 右侧内容 */}
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                        {loading ? (
                            <div className="flex h-64 items-center justify-center">
                                <span className="loading loading-spinner loading-lg text-primary" />
                            </div>
                        ) : !isAuth && !configContent ? (
                            <div className="flex flex-1 flex-col items-center justify-center space-y-5 p-12 text-center">
                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-base-200 text-primary">
                                    <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="text-lg font-bold">{tc('config.authRequired')}</h3>
                                    <p className="text-sm text-base-content/60">{tc('config.authRequiredDesc')}</p>
                                </div>
                                <button type="button" onClick={handleImportKey} className="btn btn-primary btn-wide rounded-xl shadow-lg shadow-primary/20">
                                    {tc('config.importKey')}
                                </button>
                            </div>
                        ) : (
                            <div className="scrollbar-none overscroll-contain min-h-0 flex-1 overflow-y-auto bg-base-100" data-config-scroll>
                                {mode === 'code' ? (
                                    <textarea
                                        className="scrollbar-none overscroll-contain h-full min-h-[420px] w-full resize-none border-none bg-base-100 p-5 font-mono text-sm focus:outline-none"
                                        value={configContent}
                                        onChange={e => { setConfigContent(e.target.value); setIsDirty(true) }}
                                        spellCheck={false}
                                    />
                                ) : (
                                    <div className="p-4 sm:p-6">
                                        <div className="mb-5">
                                            <h2 className="text-lg font-bold">{activeCat.label}</h2>
                                            <p className="mt-0.5 text-xs text-base-content/55">{activeCat.desc}</p>
                                        </div>
                                        {renderCategory()}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
