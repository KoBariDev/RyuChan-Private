import { useState } from 'react'
import { CustomSelect } from '../components/ui/custom-select'
import { SOCIAL_PRESETS, COMMENT_PROVIDERS } from './constants'
import { tc } from '@/i18n/client'
import {
    Section, Field, TextField, NumField, SelectField, ToggleField, ThemeSelectField,
    DateFormatField, ImageCard, DragList, RemoveButton, DRAG_HINT, PAGE_LABELS, menuPageKey, inputCls,
} from './fields'

/** 各分类的渲染函数（原 ConfigPage 内闭包，机械抽出；ctx 为 ConfigPage 传入的编辑器状态） */
export function createConfigSections(ctx: any) {
    const { ed, cfg, up, category, setCategory, activeCat, configContent, currentTitleType, customPlaylistText, getCustomPlaylistSongs, handleFooterSocialChange, handleImageSelect, handleImportKey, handleSave, handleSetTitleType, handleSocialChange, imageInputRef, isAuth, isTempId, keyInputRef, loading, mode, onChoosePrivateKey, parsedConfig, removeFooterSocial, removePlaylistEntry, removeSocial, saving, selectedPlaylistId, setConfigContent, setCustomPlaylistText, setIsDirty, setMode, setMusicData, setMusicDataDirty, setSelectedPlaylistId, triggerImageUpload, updateConfigValue, updatePlaylistEntry, uploadTarget, uploadingImage } = ctx

    const socialList = (kind: 'sidebar' | 'footer') => {
        const items: any[] = cfg.user?.[kind]?.social || []
        const onChange = kind === 'sidebar' ? handleSocialChange : handleFooterSocialChange
        const onRemove = kind === 'sidebar' ? removeSocial : removeFooterSocial
        const onAdd = kind === 'sidebar' ? ed.addSocial : ed.addFooterSocial
        const onReorder = kind === 'sidebar' ? ed.reorderSocial : ed.reorderFooterSocial
        return (
            <DragList
                items={items}
                onReorder={onReorder}
                onAdd={onAdd}
                addLabel={tc('config.addButton')}
                hint={DRAG_HINT + tc('config.emailFormatHint')}
                renderItem={(item: any, index: number) => (
                    <div className="flex items-center gap-2 pr-1">
                        <div className="w-28 shrink-0 sm:w-32">
                            <CustomSelect
                                value={SOCIAL_PRESETS.find(p => p.value === item.svg)?.value || 'ri:link'}
                                onChange={val => onChange(index, 'svg', val)}
                                options={SOCIAL_PRESETS}
                                className="[&>button]:rounded-xl [&>button]:py-1.5"
                            />
                        </div>
                        <input type="text"
                            className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                            placeholder={tc('config.linkPlaceholder')} value={item.href || ''}
                            onChange={e => onChange(index, 'href', e.target.value)} />
                        <RemoveButton onClick={() => onRemove(index)} />
                    </div>
                )}
            />
        )
    }

    const renderBasic = () => (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <ImageCard label={tc('config.avatar')} desc={tc('config.avatarDesc')} round fallback="/profile.webp"
                    value={cfg.user?.avatar || ''} onChange={v => up('user.avatar', v)}
                    onUpload={() => triggerImageUpload('user.avatar')}
                    uploading={uploadingImage && uploadTarget === 'user.avatar'} />
                <ImageCard label={tc('config.favicon')} desc={tc('config.faviconDesc')} fallback="/favicon.ico"
                    value={cfg.site?.favicon || ''} onChange={v => up('site.favicon', v)}
                    onUpload={() => triggerImageUpload('site.favicon')}
                    uploading={uploadingImage && uploadTarget === 'site.favicon'} />
            </div>
            <Section title={tc('config.siteOwnerSection')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label={tc('config.siteTitle')} value={cfg.site?.title || ''} onChange={v => up('site.title', v)} />
                    <TextField label={tc('config.browserTab')} value={cfg.site?.tab || ''} onChange={v => up('site.tab', v)} />
                    {/* 左：标题图片大图占满整块高度居中；右：上类型选择、下 URL+更换 */}
                    <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-stretch">
                        {/* 图片框高度与右侧两行整体一致：绝对定位填满，不由图片比例撑高 */}
                        <div className="relative h-28 shrink-0 rounded-2xl border border-base-200 bg-base-200/40 sm:h-auto sm:w-72">
                            <img src={cfg.user?.title_image || cfg.user?.titleImage || '/logo.webp'} alt={tc('config.titleImage')}
                                className="absolute inset-0 h-full w-full object-contain object-center p-3" />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                            <Field label={tc('config.titleDisplay')}>
                                <div className="join w-full rounded-xl bg-base-200 p-1">
                                    {(['image', 'text'] as const).map(t => (
                                        <button key={t} type="button" onClick={() => handleSetTitleType(t)}
                                            className={`join-item btn btn-sm flex-1 border-none ${currentTitleType === t ? 'btn-primary shadow' : 'btn-ghost text-base-content/60'}`}>
                                            {t === 'image' ? tc('config.titleDisplayImage') : tc('config.titleDisplayText')}
                                        </button>
                                    ))}
                                </div>
                            </Field>
                            <Field label={tc('config.titleImage')}>
                                <div className="flex items-center gap-2.5">
                                    <input type="text"
                                        className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        value={cfg.user?.title_image || cfg.user?.titleImage || ''} placeholder={tc('config.imagePathPlaceholder')}
                                        onChange={e => up('user.title_image', e.target.value)} />
                                    <button type="button" onClick={() => triggerImageUpload('user.title_image')}
                                        disabled={uploadingImage && uploadTarget === 'user.title_image'}
                                        className="btn btn-sm btn-outline btn-primary shrink-0 rounded-full px-4">
                                        {uploadingImage && uploadTarget === 'user.title_image' ? <span className="loading loading-spinner loading-xs" /> : tc('config.replace')}
                                    </button>
                                </div>
                            </Field>
                        </div>
                    </div>
                    <TextField label={tc('config.userName')} value={cfg.user?.name || ''} onChange={v => up('user.name', v)} />
                    <TextField label={tc('config.userSite')} value={cfg.user?.site || ''} onChange={v => up('user.site', v)} />
                    <TextField label={tc('config.userDescription')} span value={cfg.user?.description || ''} onChange={v => up('user.description', v)} placeholder="Ciallo～(∠・ω<)⌒★" />
                    <Field label={tc('config.siteDescription')} span>
                        <textarea className="textarea textarea-bordered h-20 w-full resize-none rounded-xl bg-base-100 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={cfg.site?.description || ''} onChange={e => up('site.description', e.target.value)} />
                    </Field>
                    <DateFormatField value={cfg.site?.date_format || ''} onChange={v => up('site.date_format', v)} />
                    <SelectField label={tc('config.siteLanguage')} value={cfg.site?.language || 'zh'} onChange={v => up('site.language', v)}
                        options={[
                            { value: 'zh', label: '中文' },
                            { value: 'en', label: 'English' },
                            { value: 'ja', label: '日本語' },
                        ]} hint={tc('config.siteLanguageHint')} />
                    <NumField label={tc('config.postsPerPage')} min={1} value={cfg.site?.blog?.pageSize} onChange={v => up('site.blog.pageSize', v)} />
                </div>
            </Section>
            <Section title={tc('config.donateSection')}>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <ImageCard label={tc('config.wechatQr')} desc={tc('config.qrDesc')} fallback="/WeChat.jpg"
                        value={cfg.user?.qr_wechat || ''} onChange={v => up('user.qr_wechat', v)}
                        onUpload={() => triggerImageUpload('user.qr_wechat')}
                        uploading={uploadingImage && uploadTarget === 'user.qr_wechat'} />
                    <ImageCard label={tc('config.alipayQr')} desc={tc('config.qrDesc')} fallback="/Alipay.jpg"
                        value={cfg.user?.qr_alipay || ''} onChange={v => up('user.qr_alipay', v)}
                        onUpload={() => triggerImageUpload('user.qr_alipay')}
                        uploading={uploadingImage && uploadTarget === 'user.qr_alipay'} />
                </div>
            </Section>
            <Section title={tc('config.icpSection')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label={tc('config.icpNumber')} value={cfg.site?.icp || ''} onChange={v => up('site.icp', v)} placeholder={tc('config.icpPlaceholder')} />
                    <TextField label={tc('config.icpLink')} value={cfg.site?.icp_link || ''} onChange={v => up('site.icp_link', v)} placeholder="https://beian.miit.gov.cn/" />
                </div>
            </Section>
        </div>
    )

    const bannerSection = () => {
        const bannerImages: string[] = cfg.site?.banner?.images || []
        return (
                <Section title={tc('config.bannerSection')}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField label={tc('config.bannerMode')} value={cfg.site?.banner?.defaultMode || 'normal'} onChange={v => up('site.banner.defaultMode', v)}
                            options={[
                                { value: 'normal', label: tc('config.bannerModeNormal') },
                                { value: 'fullscreen', label: tc('config.bannerModeFullscreen') },
                                { value: 'background', label: tc('config.bannerModeBackground') },
                                { value: 'hidden', label: tc('config.bannerModeHidden') },
                            ]} hint={tc('config.firstVisitHint')} />
                        <TextField label={tc('config.bannerHeight')} mono value={cfg.site?.banner?.height || ''} onChange={v => up('site.banner.height', v)} placeholder="52vh" />
                        <TextField label={tc('config.randomWallpaperApi')} span mono value={cfg.site?.banner?.randomUrl || ''} onChange={v => up('site.banner.randomUrl', v)} placeholder="https://t.alcy.cc/ycy" />
                        <NumField label={tc('config.randomWallpaperCount')} min={1} value={cfg.site?.banner?.randomCount} onChange={v => up('site.banner.randomCount', v)} />
                        {/* 开关放该组右下角空位，靠左对齐 */}
                        <div className="flex justify-start">
                            <ToggleField label={tc('config.randomWallpaper')} checked={cfg.site?.banner?.enableRandom ?? false} onChange={v => up('site.banner.enableRandom', v)} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="mb-2 text-xs font-medium text-base-content/70">{tc('config.bannerImages')}</div>
                        <DragList
                            items={bannerImages}
                            onReorder={next => up('site.banner.images', next)}
                            onAdd={() => up('site.banner.images', [...bannerImages, ''])}
                            addLabel={tc('config.addImage')}
                            hint={DRAG_HINT}
                            renderItem={(url: string, index: number) => (
                                <div className="flex items-center gap-2 pr-1">
                                    <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
                                        {url && <img src={url} alt="" className="h-full w-full object-cover" />}
                                    </div>
                                    <input type="text" className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder={tc('config.imageUrlPlaceholder')} value={url}
                                        onChange={e => { const next = [...bannerImages]; next[index] = e.target.value; up('site.banner.images', next) }} />
                                    <RemoveButton onClick={() => up('site.banner.images', bannerImages.filter((_, i) => i !== index))} />
                                </div>
                            )}
                        />
                    </div>
                </Section>
        )
    }

    const renderSocial = () => (
        <div className="space-y-5">
            <Section title={tc('config.sidebarSocial')}>{socialList('sidebar')}</Section>
            <Section title={tc('config.footerSocial')}>{socialList('footer')}</Section>
        </div>
    )

    const themeSection = () => {
        return (
                <Section title={tc('config.themeSection')} hint={tc('config.themeSectionHint')}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField span label={tc('config.themeMode')} value={cfg.site?.theme?.default || 'system'} onChange={v => up('site.theme.default', v)}
                            options={[
                                { value: 'light', label: tc('config.themeLight') },
                                { value: 'dark', label: tc('config.themeDark') },
                                { value: 'system', label: tc('config.themeSystem') },
                            ]} hint={tc('config.firstVisitOnly')} />
                        <ThemeSelectField label={tc('config.lightTheme')} value={cfg.site?.theme?.light || 'light'} onChange={v => up('site.theme.light', v)} />
                        <ThemeSelectField label={tc('config.darkTheme')} value={cfg.site?.theme?.dark || 'dark'} onChange={v => up('site.theme.dark', v)} />
                        <TextField label={tc('config.codeThemeLight')} mono value={cfg.site?.theme?.code || ''} onChange={v => up('site.theme.code', v)} placeholder="snazzy-light" />
                        <TextField label={tc('config.codeThemeDark')} mono value={cfg.site?.theme?.codeDark || ''} onChange={v => up('site.theme.codeDark', v)} placeholder="aurora-x" />
                    </div>
                </Section>
        )
    }
    const renderAppearance = () => (
        <div className="space-y-5">
            {themeSection()}
            {bannerSection()}
        </div>
    )
    const renderLayout = () => {
        const menu: any[] = cfg.site?.menu || []
        return (
            <div className="space-y-5">
                <Section title={tc('config.layoutSection')} hint={tc('config.layoutHint')}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <SelectField label={tc('config.navLayout')} value={cfg.site?.layout?.navbar || 'rail'} onChange={v => up('site.layout.navbar', v)}
                            options={[
                                { value: 'rail', label: tc('config.navRail') },
                                { value: 'top', label: tc('config.navTop') },
                                { value: 'dock', label: tc('config.navDock') },
                            ]} />
                        <SelectField label={tc('config.railSide')} value={cfg.site?.layout?.railSide || 'left'} onChange={v => up('site.layout.railSide', v)}
                            options={[{ value: 'left', label: tc('config.sideLeft') }, { value: 'right', label: tc('config.sideRight') }]} />
                        <SelectField label={tc('config.postsLayout')} value={cfg.site?.layout?.posts || 'magazine-list'} onChange={v => up('site.layout.posts', v)}
                            options={[
                                { value: 'magazine', label: tc('config.postsMagazine') },
                                { value: 'magazine-list', label: tc('config.postsMagazineList') },
                                { value: 'grid', label: tc('config.postsGrid') },
                                { value: 'list', label: tc('config.postsList') },
                            ]} />
                    </div>
                </Section>
                <Section title={tc('config.navMenu')}>
                    <DragList
                        items={menu}
                        onReorder={next => up('site.menu', next)}
                        onAdd={() => {
                            const key = `page-${Date.now().toString(36)}`
                            up('site', {
                                ...cfg.site,
                                menu: [...menu, { id: key, text: tc('config.newMenu'), href: '/', svg: 'ri:link' }],
                                pages: { ...(cfg.site?.pages || {}), [key]: { title: tc('config.newMenu'), subtitle: '' } },
                            })
                        }}
                        addLabel={tc('config.addMenuItem')}
                        hint={DRAG_HINT}
                        renderItem={(item: any, index: number) => {
                            const set = (field: string, value: string) =>
                                up('site.menu', menu.map((m, i) => (i === index ? { ...m, [field]: value } : m)))
                            return (
                                <div className="flex flex-wrap items-center gap-2 pr-1">
                                    <input type="text" className="input input-sm input-bordered w-24 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                        placeholder={tc('config.menuNamePlaceholder')} value={item.text || ''} onChange={e => set('text', e.target.value)} />
                                    <input type="text" className="input input-sm input-bordered min-w-28 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder="/path" value={item.href || ''} onChange={e => set('href', e.target.value)} />
                                    <input type="text" className="input input-sm input-bordered min-w-28 flex-1 rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                        placeholder={tc('config.menuIconPlaceholder')} value={item.svg || ''} onChange={e => set('svg', e.target.value)} />
                                    <RemoveButton onClick={() => {
                                        const pages = { ...(cfg.site?.pages || {}) }
                                        delete pages[menuPageKey(item)]
                                        up('site', { ...cfg.site, menu: menu.filter((_, i) => i !== index), pages })
                                    }} />
                                </div>
                            )
                        }}
                    />
                </Section>
            </div>
        )
    }

    const renderPages = () => {
        const typewriterTexts: string[] = cfg.site?.pages?.home?.typewriterTexts || []
        const menu: any[] = cfg.site?.menu || []
        const menuKeys = menu.map(menuPageKey)
        const pageRows: { key: string; label: string }[] = [
            { key: 'home', label: PAGE_LABELS.home },
            ...menu.filter((m, i) => menuKeys[i] !== 'home').map(m => ({ key: menuPageKey(m), label: m.text || PAGE_LABELS[menuPageKey(m)] || menuPageKey(m) })),
            ...Object.keys(cfg.site?.pages || {})
                .filter(k => k !== 'home' && !menuKeys.includes(k))
                .map(k => ({ key: k, label: PAGE_LABELS[k] || k })),
        ].filter((row, i, arr) => arr.findIndex(r => r.key === row.key) === i)
        return (
            <div className="space-y-5">
                <Section title={tc('config.catPages')} hint={tc('config.pageTitlesHint')}>
                    <div className="space-y-2">
                        {pageRows.map(({ key, label }) => (
                            <div key={key} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 sm:grid-cols-[3.5rem_1fr_1.4fr]">
                                <span className="text-xs font-medium text-base-content/60">{label}</span>
                                <input type="text" className="input input-sm input-bordered min-w-0 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                    placeholder={tc('config.titlePlaceholder')} value={cfg.site?.pages?.[key]?.title || ''}
                                    onChange={e => up(`site.pages.${key}.title`, e.target.value)} />
                                <input type="text" className="input input-sm input-bordered col-span-2 min-w-0 rounded-xl bg-base-100 focus:border-primary focus:outline-none sm:col-span-1"
                                    placeholder={tc('config.subtitlePlaceholder')} value={cfg.site?.pages?.[key]?.subtitle || ''}
                                    onChange={e => up(`site.pages.${key}.subtitle`, e.target.value)} />
                            </div>
                        ))}
                    </div>
                </Section>
                <Section title={tc('config.typewriterSection')}>
                    {/* 三项一行：开关按内容、字数固定宽、地址弹性宽 */}
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
                        <div className="shrink-0 lg:w-64">
                            <ToggleField tall label={tc('config.typewriterApiToggle')} hint={tc('config.typewriterApiHint')}
                                checked={cfg.site?.pages?.home?.typewriterApi ?? true}
                                onChange={v => up('site.pages.home.typewriterApi', v)} />
                        </div>
                        <div className="shrink-0 lg:w-40">
                            <NumField label={tc('config.typewriterMaxLength')} min={1} value={cfg.site?.pages?.home?.typewriterMaxLength}
                                onChange={v => up('site.pages.home.typewriterMaxLength', v)} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <TextField label={tc('config.typewriterApiUrl')} mono value={cfg.site?.pages?.home?.typewriterApiUrl || ''}
                                onChange={v => up('site.pages.home.typewriterApiUrl', v)}
                                placeholder="https://v1.hitokoto.cn/?c=i&c=d"
                                hint={tc('config.typewriterApiUrlHint')} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <div className="mb-2 text-xs font-medium text-base-content/70">{tc('config.localSentences')}</div>
                        <DragList
                            items={typewriterTexts}
                            onReorder={next => up('site.pages.home.typewriterTexts', next)}
                            onAdd={() => up('site.pages.home.typewriterTexts', [...typewriterTexts, ''])}
                            addLabel={tc('config.addSentence')}
                            hint={DRAG_HINT}
                            renderItem={(text: string, index: number) => (
                                <div className="flex items-center gap-2 pr-1">
                                    <input type="text" className="input input-sm input-bordered min-w-0 flex-1 rounded-xl bg-base-100 focus:border-primary focus:outline-none"
                                        placeholder={tc('config.sentencePlaceholder')} value={text}
                                        onChange={e => { const next = [...typewriterTexts]; next[index] = e.target.value; up('site.pages.home.typewriterTexts', next) }} />
                                    <RemoveButton onClick={() => up('site.pages.home.typewriterTexts', typewriterTexts.filter((_, i) => i !== index))} />
                                </div>
                            )}
                        />
                    </div>
                </Section>
            </div>
        )
    }

    const renderMusic = () => {
        const playlists: any[] = cfg.music?.playlists || []
        return (
            <div className="space-y-5">
                <Section title={tc('config.playlistsSection')} hint={tc('config.playlistCountHint', { count: playlists.length, dragHint: DRAG_HINT })}>
                    <DragList
                        items={playlists}
                        onReorder={ed.reorderPlaylists}
                        onAdd={ed.addPlaylistEntry}
                        addLabel={tc('config.addPlaylist')}
                        isDraggable={item => selectedPlaylistId !== item.id}
                        renderItem={(item: any, index: number) => {
                            const isSelected = selectedPlaylistId === item.id
                            return (
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedPlaylistId(isSelected ? null : item.id || null)}
                                        className="flex w-full items-center gap-2.5 p-2.5 text-left"
                                    >
                                        <span className={`badge badge-sm shrink-0 font-mono ${isSelected ? 'badge-primary' : ''}`}>
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name || tc('config.unnamedPlaylist')}</span>
                                        {item.type !== 'custom' && (
                                            <span className="badge badge-xs badge-outline h-auto shrink-0 py-0.5">
                                                {(item.server || 'netease') === 'tencent' ? tc('config.qqMusic') : tc('config.netease')}
                                            </span>
                                        )}
                                        <span className={`badge badge-xs h-auto max-w-28 shrink-0 truncate py-0.5 font-mono ${item.type === 'custom' ? 'badge-info' : 'badge-ghost'}`}>
                                            {item.type === 'custom' ? tc('config.customBadge') : isTempId(item.id) ? tc('config.notSet') : item.id}
                                        </span>
                                        <svg className={`h-4 w-4 shrink-0 text-base-content/40 transition-transform ${isSelected ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
                                    </button>
                                    {isSelected && (
                                        <div className="space-y-3 border-t border-base-200 p-3">
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <TextField label={tc('config.playlistName')} value={item.name || ''} placeholder={tc('config.playlistNamePlaceholder')}
                                                    onChange={v => updatePlaylistEntry(index, 'name', v)} />
                                                <SelectField label={tc('config.playlistType')} value={item.type || 'id'}
                                                    onChange={v => updatePlaylistEntry(index, 'type', v)}
                                                    options={[
                                                        { value: 'id', label: tc('config.playlistTypeId') },
                                                        { value: 'custom', label: tc('config.playlistTypeCustom') },
                                                    ]} />
                                                {(item.type || 'id') !== 'custom' && (
                                                    <SelectField label={tc('config.musicSource')} value={item.server || 'netease'}
                                                        onChange={v => updatePlaylistEntry(index, 'server', v)}
                                                        options={[
                                                            { value: 'netease', label: tc('config.neteaseFull') },
                                                            { value: 'tencent', label: tc('config.qqMusicFull') },
                                                        ]} />
                                                )}
                                                <Field label={item.type === 'custom' ? tc('config.customPlaylistId') : (item.server || 'netease') === 'tencent' ? tc('config.qqPlaylistId') : tc('config.neteasePlaylistId')}>
                                                    <input
                                                        type="text"
                                                        className={`${inputCls} font-mono text-xs`}
                                                        placeholder={tc('config.example', { value: item.type === 'custom' ? 'my_playlist_01' : (item.server || 'netease') === 'tencent' ? '8252069661' : '17957187425' })}
                                                        defaultValue={isTempId(item.id) ? '' : item.id || ''}
                                                        onBlur={e => {
                                                            const newVal = e.target.value || `__new_${index}`
                                                            updatePlaylistEntry(index, 'id', newVal)
                                                            setSelectedPlaylistId(newVal)
                                                        }}
                                                    />
                                                </Field>
                                            </div>
                                            {item.type === 'custom' && (
                                                <Field label={tc('config.customMusicJson')}>
                                                    <textarea
                                                        className="textarea textarea-bordered h-56 w-full rounded-xl bg-base-100 font-mono text-xs focus:border-primary focus:outline-none"
                                                        placeholder={tc('config.customMusicJsonPlaceholder')}
                                                        value={customPlaylistText[item.id] ?? getCustomPlaylistSongs(item.id)}
                                                        onChange={e => {
                                                            const rawText = e.target.value
                                                            setCustomPlaylistText((prev: any) => ({ ...prev, [item.id]: rawText }))
                                                            setMusicDataDirty(true)
                                                            setIsDirty(true)
                                                            try {
                                                                let songs: any[] = []
                                                                if (rawText.trim()) songs = JSON.parse(rawText).songs || []
                                                                setMusicData((prev: any) => {
                                                                    const newData = JSON.parse(JSON.stringify(prev || { songs: [], playlistCounts: {}, playlistSongs: {} }))
                                                                    if (!newData.playlistSongs) newData.playlistSongs = {}
                                                                    newData.playlistSongs[item.id] = songs
                                                                    if (!newData.playlistCounts) newData.playlistCounts = {}
                                                                    newData.playlistCounts[item.id] = songs.length
                                                                    const songMap = new Map()
                                                                    Object.values(newData.playlistSongs || {}).forEach(plSongs => {
                                                                        ;(plSongs as any[]).forEach(song => { if (song.url) songMap.set(song.url, song) })
                                                                    })
                                                                    newData.songs = Array.from(songMap.values())
                                                                    return newData
                                                                })
                                                            } catch (_) { /* JSON 未写完，保留原文 */ }
                                                        }}
                                                        spellCheck={false}
                                                    />
                                                </Field>
                                            )}
                                            <div className="flex justify-end border-t border-base-200 pt-2">
                                                <button type="button" onClick={() => removePlaylistEntry(index)} className="btn btn-xs btn-outline btn-error rounded-lg">
                                                    {tc('config.deletePlaylist')}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        }}
                    />
                </Section>
                <Section title={tc('config.musicApiSection')}>
                    <TextField label={tc('config.apiUrl')} mono span value={cfg.music?.api || ''} onChange={v => up('music.api', v.trim())}
                        placeholder="https://music.kobari.de5.net/api"
                        hint={tc('config.musicApiHint')} />
                </Section>
            </div>
        )
    }

    const renderComments = () => {
        const provider = cfg.comments?.type || 'giscus'
        return (
            <div>
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex shrink-0 gap-1.5 sm:w-36 sm:flex-col">
                        {COMMENT_PROVIDERS.map(pv => (
                            <button key={pv.value} type="button" onClick={() => up('comments.type', pv.value)}
                                className={`flex-1 rounded-xl px-3.5 py-2.5 text-left text-sm transition-all sm:flex-none ${
                                    provider === pv.value
                                        ? 'bg-primary font-semibold text-primary-content shadow-md shadow-primary/30'
                                        : 'bg-base-200/60 text-base-content/65 hover:bg-base-300/60 hover:text-base-content'
                                }`}>
                                {pv.label}
                                {provider === pv.value && <span className="mt-0.5 block text-[11px] font-normal opacity-80">{tc('config.currentProvider')}</span>}
                            </button>
                        ))}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <h4 className="text-sm font-bold">{COMMENT_PROVIDERS.find(pv => pv.value === provider)?.label}</h4>
                            <ToggleField flush label={tc('config.enableComments')} checked={cfg.comments?.enable ?? false} onChange={v => up('comments.enable', v)} />
                        </div>
                        {provider === 'twikoo' && (
                            <div>
                                <TextField label="Env ID" mono span value={cfg.comments?.twikoo?.envId || ''} onChange={v => up('comments.twikoo.envId', v)} placeholder="https://twikoo.example.com/" />
                            </div>
                        )}
                        {provider === 'waline' && (
                            <div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <TextField label="Server URL" mono value={cfg.comments?.waline?.serverURL || ''} onChange={v => up('comments.waline.serverURL', v)} placeholder="https://your-waline.vercel.app" />
                                    <TextField label={tc('config.commentsLang')} mono value={cfg.comments?.waline?.lang || ''} onChange={v => up('comments.waline.lang', v)} placeholder="zh" />
                                </div>
                            </div>
                        )}
                        {provider === 'giscus' && (
                            <div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <TextField label="Repo" mono value={cfg.comments?.giscus?.repo || ''} onChange={v => up('comments.giscus.repo', v)} placeholder="owner/repo" />
                                    <TextField label="Repo ID" mono value={cfg.comments?.giscus?.repoId || ''} onChange={v => up('comments.giscus.repoId', v)} />
                                    <TextField label="Category" value={cfg.comments?.giscus?.category || ''} onChange={v => up('comments.giscus.category', v)} />
                                    <TextField label="Category ID" mono value={cfg.comments?.giscus?.categoryId || ''} onChange={v => up('comments.giscus.categoryId', v)} />
                                    <SelectField label={tc('config.giscusMapping')} value={cfg.comments?.giscus?.mapping || 'pathname'} onChange={v => up('comments.giscus.mapping', v)}
                                        options={['pathname', 'url', 'title', 'og:title', 'specific', 'number'].map(v => ({ value: v, label: v }))} />
                                    <TextField label={tc('config.commentsLang')} mono value={cfg.comments?.giscus?.lang || ''} onChange={v => up('comments.giscus.lang', v)} placeholder="zh-CN" />
                                    <SelectField label={tc('config.inputPosition')} value={cfg.comments?.giscus?.inputPosition || 'top'} onChange={v => up('comments.giscus.inputPosition', v)}
                                        options={[{ value: 'top', label: tc('config.positionTop') }, { value: 'bottom', label: tc('config.positionBottom') }]} />
                                    <SelectField label={tc('config.loadingMode')} value={cfg.comments?.giscus?.loading || 'lazy'} onChange={v => up('comments.giscus.loading', v)}
                                        options={[{ value: 'lazy', label: tc('config.loadingLazy') }, { value: 'eager', label: tc('config.loadingEager') }]} />
                                    <ToggleField label={tc('config.reactions')} checked={String(cfg.comments?.giscus?.reactionsEnabled ?? '1') === '1'}
                                        onChange={v => up('comments.giscus.reactionsEnabled', v ? '1' : '0')} />
                                    <ToggleField label={tc('config.emitMetadata')} checked={String(cfg.comments?.giscus?.emitMetadata ?? '0') === '1'}
                                        onChange={v => up('comments.giscus.emitMetadata', v ? '1' : '0')} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    }


    const renderRepo = () => (
        <div className="space-y-5">
            <Section title={tc('config.githubRepoSection')} hint={tc('config.githubRepoHint')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Owner" mono value={cfg.github?.owner || ''} onChange={v => up('github.owner', v)} />
                    <TextField label="Repo" mono value={cfg.github?.repo || ''} onChange={v => up('github.repo', v)} />
                    <TextField label="Branch" mono value={cfg.github?.branch || ''} onChange={v => up('github.branch', v)} placeholder="main" />
                    <TextField label="GitHub App ID" mono value={String(cfg.github?.appId ?? '')} onChange={v => up('github.appId', v)} />
                    <TextField label={tc('config.encryptKey')} mono span value={cfg.github?.encryptKey || ''} onChange={v => up('github.encryptKey', v)}
                        hint={tc('config.encryptKeyHint')} />
                </div>
            </Section>
            <Section title={tc('config.pageAnime')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Bilibili UID" mono value={String(cfg.anime?.bilibili?.uid ?? '')} onChange={v => up('anime.bilibili.uid', v)} placeholder={tc('config.example', { value: '1536411565' })} />
                    <TextField label="TMDB List ID" mono value={String(cfg.anime?.tmdb?.listId ?? '')} onChange={v => up('anime.tmdb.listId', v)} />
                    <TextField label="TMDB API Key" mono span value={cfg.anime?.tmdb?.apiKey || ''} onChange={v => up('anime.tmdb.apiKey', v)} />
                </div>
            </Section>
        </div>
    )

    const renderStats = () => (
        <div className="space-y-5">
            <Section title={tc('config.umamiSection')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextField label="Base URL" mono span value={cfg.umami?.baseUrl || ''} onChange={v => up('umami.baseUrl', v)} placeholder="https://cloud.umami.is" />
                    <TextField label="Website ID" mono value={cfg.umami?.websiteId || ''} onChange={v => up('umami.websiteId', v)} />
                    <TextField label="Share ID" mono value={cfg.umami?.shareId || ''} onChange={v => up('umami.shareId', v)} />
                    <TextField label={tc('config.dashboardUrl')} mono span value={cfg.umami?.dashboardUrl || ''} onChange={v => up('umami.dashboardUrl', v)} placeholder={tc('config.dashboardUrlPlaceholder')} />
                    <TextField label={tc('config.timezone')} mono value={cfg.umami?.timezone || ''} onChange={v => up('umami.timezone', v)} placeholder="Asia/Shanghai" />
                    {/* 启用开关放区块右下角空位，靠左对齐 */}
                    <div className="flex justify-start">
                        <ToggleField label={tc('config.enableUmami')} checked={cfg.umami?.enable ?? false} onChange={v => up('umami.enable', v)} />
                    </div>
                </div>
            </Section>
            <Section title={tc('config.weatherSection')}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-3">
                        <TextField label={tc('config.city')} value={cfg.weather?.city || ''} onChange={v => up('weather.city', v)} placeholder={tc('config.cityPlaceholder')} />
                    </div>
                    <NumField label={tc('config.latitude')} step="0.01" value={cfg.weather?.latitude} onChange={v => up('weather.latitude', v)} />
                    <NumField label={tc('config.longitude')} step="0.01" value={cfg.weather?.longitude} onChange={v => up('weather.longitude', v)} />
                    {/* 启用开关放区块右下角空位，靠左对齐 */}
                    <div className="flex justify-start">
                        <ToggleField label={tc('config.enableWeather')} checked={cfg.weather?.enable ?? true} onChange={v => up('weather.enable', v)} />
                    </div>
                </div>
            </Section>
        </div>
    )

    return { renderBasic, renderSocial, renderAppearance, renderLayout, renderPages, renderMusic, renderComments, renderRepo, renderStats }
}
